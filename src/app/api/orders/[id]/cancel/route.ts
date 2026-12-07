import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/server/auth";
import { prisma } from "@/server/db";
import { checkSameOrigin } from "@/server/security";
import { transitionOrder, IllegalTransitionError, TransitionAuthorizationError } from "@/server/orders/transitions";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };
const cancelSchema = z.object({ reason: z.string().trim().max(300).optional() }).strict();

export async function POST(request: NextRequest, context: RouteContext) {
  const originError = checkSameOrigin(request);
  if (originError) return originError;

  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "The request body must be valid JSON." }, { status: 400 });
  }
  const parsed = cancelSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid cancellation request." }, { status: 400 });

  const { id } = await context.params;
  const order = await prisma.order.findUnique({ where: { id }, select: { id: true, userId: true } });
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  if (user.role !== "ADMIN" && order.userId !== user.id) {
    return NextResponse.json({ error: "You do not have permission to cancel this order." }, { status: 403 });
  }

  try {
    const updated = await prisma.$transaction((tx) => transitionOrder(tx, {
      orderId: id,
      to: "CANCELLED",
      actorUserId: user.id,
      actorRole: user.role === "ADMIN" ? "ADMIN" : "CUSTOMER",
      ...(user.role === "ADMIN" ? { reason: parsed.data.reason } : {}),
    }));
    return NextResponse.json({ order: updated });
  } catch (error) {
    if (error instanceof IllegalTransitionError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof TransitionAuthorizationError) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    console.error("Order cancellation failed", error);
    return NextResponse.json({ error: "Could not cancel this order." }, { status: 500 });
  }
}
