import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/db";
import { authorizeSimulatedPayment } from "@/server/payments/simulated-payment";
import { transitionOrder } from "@/server/orders/transitions";

export class PaymentConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PaymentConflictError";
  }
}

export class PaymentNotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PaymentNotFoundError";
  }
}

export type PaymentOutcome =
  | { kind: "approved"; order: unknown; reference: string }
  | { kind: "declined"; message: string; attemptNumber: number }
  | { kind: "replayed"; order: unknown; status: string; reference: string | null }
  | { kind: "pending"; attemptNumber: number }
  | { kind: "conflict"; message: string };

type LockedOrder = {
  id: string;
  userId: string;
  status: string;
  quoteAmountCents: number;
  quoteCurrency: string;
  quoteExpiresAt: Date;
  publicId: string;
};

async function lockAndReadOrder(tx: Prisma.TransactionClient, orderId: string) {
  await tx.$queryRaw`SELECT "id" FROM "Order" WHERE "id" = ${orderId} FOR UPDATE`;
  const order = await tx.order.findUnique({ where: { id: orderId } });
  if (!order) throw new PaymentNotFoundError("Order not found.");
  return order as LockedOrder;
}

export async function processSimulatedPayment(input: {
  orderId: string;
  userId: string;
  idempotencyKey: string;
}): Promise<PaymentOutcome> {
  const existing = await prisma.paymentAttempt.findUnique({
    where: { idempotencyKey: input.idempotencyKey },
  });
  if (existing) {
    if (existing.orderId !== input.orderId) {
      throw new PaymentConflictError("That idempotency key has already been used for another case.");
    }
    const order = await prisma.order.findUnique({ where: { id: input.orderId } });
    // Idempotent replay must enforce ownership just like a fresh payment attempt.
    if (!order || order.userId !== input.userId) {
      throw new PaymentNotFoundError("Order not found.");
    }
    if (existing.status === "SUCCEEDED" && order) {
      return { kind: "replayed", order, status: existing.status, reference: existing.reference };
    }
    if (existing.status === "PENDING") {
      return { kind: "pending", attemptNumber: existing.attemptNumber };
    }
    return {
      kind: "declined",
      message: existing.failureMessage ?? "This simulated payment attempt was already declined.",
      attemptNumber: existing.attemptNumber,
    };
  }

  const started = await prisma.$transaction(async (tx) => {
    const order = await lockAndReadOrder(tx, input.orderId);
    if (order.userId !== input.userId) throw new PaymentNotFoundError("Order not found.");
    if (order.status !== "AWAITING_PAYMENT") {
      throw new PaymentConflictError("This case is not waiting for payment.");
    }
    if (order.quoteExpiresAt.getTime() <= Date.now()) {
      throw new PaymentConflictError("The quote has expired. Create a new case to receive a fresh quote.");
    }

    const pending = await tx.paymentAttempt.findFirst({
      where: { orderId: order.id, status: "PENDING" },
      select: { attemptNumber: true },
    });
    if (pending) {
      throw new PaymentConflictError("A simulated payment attempt is already being processed.");
    }

    const maximum = await tx.paymentAttempt.aggregate({
      where: { orderId: order.id },
      _max: { attemptNumber: true },
    });
    const attemptNumber = (maximum._max.attemptNumber ?? 0) + 1;
    const attempt = await tx.paymentAttempt.create({
      data: {
        orderId: order.id,
        attemptNumber,
        idempotencyKey: input.idempotencyKey,
        provider: "SIMULATED",
        status: "PENDING",
        amountCents: order.quoteAmountCents,
        currency: order.quoteCurrency,
      },
    });
    await tx.auditLog.create({
      data: {
        actorUserId: input.userId,
        actorRole: "CUSTOMER",
        action: "payment.attempt.started",
        targetType: "PaymentAttempt",
        targetId: attempt.id,
        metadata: { orderId: order.id, publicId: order.publicId, attemptNumber, simulated: true },
      },
    });

    return {
      orderId: order.id,
      publicId: order.publicId,
      attemptId: attempt.id,
      attemptNumber,
      amountCents: order.quoteAmountCents,
      currency: order.quoteCurrency,
    };
  });

  const authorization = await authorizeSimulatedPayment({
    amountCents: started.amountCents,
    currency: started.currency,
  });

  if (!authorization.approved) {
    await prisma.$transaction(async (tx) => {
      await tx.paymentAttempt.update({
        where: { id: started.attemptId },
        data: {
          status: "FAILED",
          failureCode: authorization.failureCode,
          failureMessage: authorization.failureMessage,
        },
      });
      await tx.orderEvent.create({
        data: {
          orderId: started.orderId,
          type: "STATUS",
          message: `${started.publicId}: Simulated payment attempt ${started.attemptNumber} failed. No funds were charged.`,
          payload: { type: "PAYMENT_ATTEMPT_FAILED", attemptNumber: started.attemptNumber },
        },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: input.userId,
          actorRole: "CUSTOMER",
          action: "payment.attempt.failed",
          targetType: "PaymentAttempt",
          targetId: started.attemptId,
          metadata: {
            orderId: started.orderId,
            attemptNumber: started.attemptNumber,
            failureCode: authorization.failureCode,
            simulated: true,
          },
        },
      });
    });

    return {
      kind: "declined",
      message: authorization.failureMessage,
      attemptNumber: started.attemptNumber,
    };
  }

  const result = await prisma.$transaction(async (tx) => {
    const latest = await lockAndReadOrder(tx, started.orderId);
    if (latest.status !== "AWAITING_PAYMENT") {
      const message = "The case changed state before the simulated payment completed. No funds were charged.";
      await tx.paymentAttempt.update({
        where: { id: started.attemptId },
        data: {
          status: "FAILED",
          failureCode: "ORDER_STATE_CHANGED",
          failureMessage: message,
        },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: input.userId,
          actorRole: "SYSTEM",
          action: "payment.attempt.aborted",
          targetType: "PaymentAttempt",
          targetId: started.attemptId,
          metadata: { orderId: started.orderId, reason: "ORDER_STATE_CHANGED", simulated: true },
        },
      });
      return { kind: "conflict" as const, message };
    }

    const authorizedAt = new Date();
    await tx.paymentAttempt.update({
      where: { id: started.attemptId },
      data: {
        status: "SUCCEEDED",
        reference: authorization.reference,
        authorizedAt,
      },
    });
    await tx.order.update({
      where: { id: started.orderId },
      data: { paymentReference: authorization.reference, paidAt: authorizedAt },
    });
    await tx.auditLog.create({
      data: {
        actorUserId: input.userId,
        actorRole: "CUSTOMER",
        action: "payment.attempt.succeeded",
        targetType: "PaymentAttempt",
        targetId: started.attemptId,
        metadata: {
          orderId: started.orderId,
          publicId: started.publicId,
          attemptNumber: started.attemptNumber,
          reference: authorization.reference,
          simulated: true,
        },
      },
    });

    await transitionOrder(tx, {
      orderId: started.orderId,
      to: "PAID",
      actorUserId: null,
      actorRole: "SYSTEM",
      reason: "Simulated payment authorization succeeded.",
    });
    const order = await transitionOrder(tx, {
      orderId: started.orderId,
      to: "QUEUED",
      actorRole: "SYSTEM",
      reason: "Case queued after simulated payment.",
    });
    return { kind: "approved" as const, order };
  });

  if (result.kind === "conflict") {
    return { kind: "conflict", message: result.message };
  }
  return { kind: "approved", order: result.order, reference: authorization.reference };
}
