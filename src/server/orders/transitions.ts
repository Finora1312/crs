import type { Prisma } from "@/generated/prisma/client";
import { canTransition, type OrderStatus } from "@/domain/order-status";
import { CANONICAL_SIMULATION_DISCLAIMER } from "@/domain/disclaimer";

export type TransitionActorRole = "CUSTOMER" | "ADMIN" | "SYSTEM";

export class IllegalTransitionError extends Error {
  constructor(from: OrderStatus, to: OrderStatus) {
    super(`Order cannot transition from ${from} to ${to}.`);
    this.name = "IllegalTransitionError";
  }
}

export class TransitionAuthorizationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TransitionAuthorizationError";
  }
}

export class OrderNotFoundError extends Error {
  constructor() {
    super("Order was not found.");
    this.name = "OrderNotFoundError";
  }
}

export function assertTransitionActor(
  from: OrderStatus,
  to: OrderStatus,
  actorRole: TransitionActorRole,
  reason?: string,
): void {
  if (!canTransition(from, to)) {
    throw new IllegalTransitionError(from, to);
  }

  if (actorRole === "ADMIN" && !reason?.trim()) {
    throw new TransitionAuthorizationError("An administrator must provide a reason for every manual transition.");
  }

  if (actorRole === "CUSTOMER") {
    const customerMayCancelFrom: readonly OrderStatus[] = [
      "SUBMITTED", "VALIDATED", "QUOTED", "AWAITING_PAYMENT", "QUEUED",
    ];
    if (to !== "CANCELLED" || !customerMayCancelFrom.includes(from)) {
      throw new TransitionAuthorizationError("Customers may only cancel their own case before scanning begins.");
    }
  }

  if (actorRole === "SYSTEM" && to === "REFUNDED") {
    throw new TransitionAuthorizationError("Refunds require an administrator.");
  }

  if (actorRole !== "CUSTOMER" && actorRole !== "ADMIN" && actorRole !== "SYSTEM") {
    throw new TransitionAuthorizationError("Unknown transition actor.");
  }
}

function statusMessage(to: OrderStatus, publicId: string): string {
  const messages: Record<OrderStatus, string> = {
    SUBMITTED: "Case submitted.",
    VALIDATED: "Incident details passed validation.",
    QUOTED: "Your simulated scan quote is ready.",
    AWAITING_PAYMENT: "The case is waiting for simulated payment.",
    PAID: "Simulated payment was authorized.",
    QUEUED: "The case has entered the scan queue.",
    SCANNING: "The seven-phase scan simulation has started.",
    ANALYZING: "The simulation is preparing synthetic findings.",
    REPORT_READY: "The synthetic report is ready for delivery.",
    DELIVERED: "Your simulated report has been delivered.",
    CANCELLED: "The case was cancelled.",
    FAILED: "The simulation could not be completed.",
    REFUNDED: "A simulated refund was recorded.",
  };

  return `${publicId}: ${messages[to]}`;
}

function notificationFor(to: OrderStatus, publicId: string, reason?: string) {
  switch (to) {
    case "REPORT_READY":
      return {
        title: "Scan complete — report ready",
        body: `The synthetic report for ${publicId} has been assembled and is being delivered.`,
      };
    case "DELIVERED":
      return {
        title: "Your simulation report is ready",
        body: `Open case ${publicId} to review the synthetic report and download its HTML copy.`,
      };
    case "FAILED":
      return {
        title: "Your simulation could not be completed",
        body: `Case ${publicId} stopped before completion.${reason ? ` Reason: ${reason}` : ""}`,
      };
    case "REFUNDED":
      return {
        title: "Simulated refund recorded",
        body: `A simulated refund was recorded for case ${publicId}. No real payment was processed.`,
      };
    case "CANCELLED":
      return {
        title: "Case cancelled",
        body: `Case ${publicId} has been cancelled in the CRS simulation.${reason ? ` Reason: ${reason}` : ""}`,
      };
    default:
      return null;
  }
}

export async function transitionOrder(
  tx: Prisma.TransactionClient,
  input: {
    orderId: string;
    to: OrderStatus;
    actorUserId?: string | null;
    actorRole: TransitionActorRole;
    reason?: string;
  },
) {
  const order = await tx.order.findUnique({
    where: { id: input.orderId },
    select: {
      id: true,
      publicId: true,
      userId: true,
      status: true,
      paymentReference: true,
      paidAt: true,
      report: true,
    },
  });
  if (!order) throw new OrderNotFoundError();

  assertTransitionActor(order.status, input.to, input.actorRole, input.reason);

  if (input.to === "REFUNDED" && !order.paidAt) {
    throw new TransitionAuthorizationError("Only a previously paid case can be refunded.");
  }
  if ((input.to === "REPORT_READY" || input.to === "DELIVERED") && !order.report) {
    throw new TransitionAuthorizationError("A case cannot be marked report-ready or delivered until its report is stored.");
  }

  const updateData: Prisma.OrderUpdateManyMutationInput = {
    status: input.to,
  };
  if (input.to === "DELIVERED") updateData.reportDeliveredAt = new Date();
  if (input.to === "FAILED") updateData.errorMessage = input.reason?.trim() || "The simulation failed.";
  if (input.to === "REFUNDED") updateData.errorMessage = null;

  // Compare-and-set prevents two concurrent actors from both recording the same old status.
  const updated = await tx.order.updateMany({
    where: { id: order.id, status: order.status },
    data: updateData,
  });
  if (updated.count !== 1) {
    throw new IllegalTransitionError(order.status, input.to);
  }

  await tx.orderEvent.create({
    data: {
      orderId: order.id,
      type: "STATUS",
      message: statusMessage(input.to, order.publicId),
      payload: {
        from: order.status,
        to: input.to,
        actorRole: input.actorRole,
      },
    },
  });

  await tx.auditLog.create({
    data: {
      actorUserId: input.actorUserId ?? null,
      actorRole: input.actorRole,
      action: `order.transition.${input.to.toLowerCase()}`,
      targetType: "Order",
      targetId: order.id,
      metadata: {
        publicId: order.publicId,
        from: order.status,
        to: input.to,
        reason: input.reason?.trim() || null,
      },
    },
  });

  if (input.to === "REFUNDED") {
    await tx.paymentAttempt.updateMany({
      where: { orderId: order.id, status: "SUCCEEDED" },
      data: { status: "REFUNDED" },
    });
  }

  const notification = notificationFor(input.to, order.publicId, input.reason);
  if (notification) {
    await tx.notification.create({
      data: {
        userId: order.userId,
        orderId: order.id,
        channel: "IN_APP",
        title: notification.title,
        body: notification.body,
      },
    });
    const recipient = await tx.order.findUniqueOrThrow({
      where: { id: order.id },
      select: { contactEmail: true },
    });
    await tx.outboxEmail.create({
      data: {
        toAddress: recipient.contactEmail,
        subject: `[SIMULATION] ${notification.title} — ${order.publicId}`,
        body: `${notification.body}\n\n${CANONICAL_SIMULATION_DISCLAIMER}`,
        status: "PENDING",
      },
    });
  }

  return tx.order.findUniqueOrThrow({
    where: { id: order.id },
    include: { findings: true, events: { orderBy: { createdAt: "asc" } } },
  });
}
