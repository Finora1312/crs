import "server-only";

import { randomBytes } from "node:crypto";
import { prisma } from "@/server/db";
import { calculateQuoteCents } from "@/domain/pricing";
import { transitionOrder } from "@/server/orders/transitions";
import type { CreateOrderInput } from "@/lib/schemas/orders";

function createPublicId(): string {
  return `CRS-SIM-${randomBytes(3).toString("hex").toUpperCase()}`;
}

export async function createCustomerOrder(user: { id: string }, input: CreateOrderInput) {
  const quoteAmountCents = calculateQuoteCents(input.tier, input.walletType);
  const quoteExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
  const publicId = createPublicId();
  const seed = randomBytes(24).toString("hex");

  return prisma.$transaction(async (tx) => {
    const order = await tx.order.create({
      data: {
        publicId,
        userId: user.id,
        status: "SUBMITTED",
        subjectName: input.subjectName,
        contactEmail: input.contactEmail.toLowerCase(),
        walletType: input.walletType,
        lastKnownAddress: input.lastKnownAddress || null,
        incidentType: input.incidentType,
        incidentAt: input.incidentDate ? new Date(`${input.incidentDate}T00:00:00.000Z`) : null,
        tier: input.tier,
        notes: input.notes || null,
        consent: true,
        quoteAmountCents,
        quoteCurrency: "USD",
        quoteExpiresAt,
        seed,
      },
      select: { id: true, publicId: true },
    });

    await tx.orderEvent.create({
      data: {
        orderId: order.id,
        type: "STATUS",
        message: `${publicId}: Case submitted.`,
        payload: { from: null, to: "SUBMITTED", actorRole: "CUSTOMER" },
      },
    });

    await tx.auditLog.create({
      data: {
        actorUserId: user.id,
        actorRole: "CUSTOMER",
        action: "order.created",
        targetType: "Order",
        targetId: order.id,
        metadata: { publicId, walletType: input.walletType, tier: input.tier },
      },
    });

    await transitionOrder(tx, {
      orderId: order.id,
      to: "VALIDATED",
      actorUserId: null,
      actorRole: "SYSTEM",
      reason: "Intake validation passed.",
    });
    await transitionOrder(tx, {
      orderId: order.id,
      to: "QUOTED",
      actorRole: "SYSTEM",
      reason: "Quote prepared.",
    });
    const finalOrder = await transitionOrder(tx, {
      orderId: order.id,
      to: "AWAITING_PAYMENT",
      actorRole: "SYSTEM",
      reason: "Waiting for customer simulated payment.",
    });

    return finalOrder;
  });
}
