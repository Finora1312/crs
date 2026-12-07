import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/server/auth";
import { checkSameOrigin } from "@/server/security";
import { processSimulatedPayment, PaymentConflictError, PaymentNotFoundError } from "@/server/payments/process-payment";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };
const paymentSchema = z.object({
  idempotencyKey: z.string().uuid().optional(),
}).strict();

export async function POST(request: NextRequest, context: RouteContext) {
  const originError = checkSameOrigin(request);
  if (originError) return originError;

  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    // An empty request is accepted; the server creates an idempotency key.
  }
  const parsed = paymentSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid payment request." }, { status: 400 });

  const { id } = await context.params;
  const idempotencyKey = parsed.data.idempotencyKey ?? randomUUID();

  try {
    const outcome = await processSimulatedPayment({
      orderId: id,
      userId: user.id,
      idempotencyKey,
    });

    if (outcome.kind === "approved" || outcome.kind === "replayed") {
      return NextResponse.json({
        order: outcome.order,
        payment: {
          simulated: true,
          replayed: outcome.kind === "replayed",
          reference: outcome.kind === "approved" ? outcome.reference : outcome.reference,
        },
      });
    }
    if (outcome.kind === "pending") {
      return NextResponse.json({ error: "A payment attempt is still processing." }, { status: 409 });
    }
    if (outcome.kind === "conflict") {
      return NextResponse.json({ error: outcome.message, simulated: true }, { status: 409 });
    }
    return NextResponse.json({
      error: outcome.message,
      attemptNumber: outcome.attemptNumber,
      simulated: true,
    }, { status: 402 });
  } catch (error) {
    if (error instanceof PaymentNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof PaymentConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    console.error("Simulated payment failed", error);
    return NextResponse.json({ error: "Could not process the simulated payment." }, { status: 500 });
  }
}
