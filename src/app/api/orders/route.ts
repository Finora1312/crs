import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/server/auth";
import { prisma } from "@/server/db";
import { createOrderSchema } from "@/lib/schemas/orders";
import { checkSameOrigin } from "@/server/security";
import { createCustomerOrder } from "@/server/orders/create-order";
import { internalError, validationError } from "@/server/http";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const orders = await prisma.order.findMany({
    where: user.role === "ADMIN" ? undefined : { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      publicId: true,
      status: true,
      tier: true,
      walletType: true,
      progress: true,
      currentPhase: true,
      quoteAmountCents: true,
      totalFoundCents: true,
      findingCount: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  return NextResponse.json({ orders });
}

export async function POST(request: NextRequest) {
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

  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);

  try {
    const order = await createCustomerOrder(user, parsed.data);
    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    console.error("Order creation failed", error);
    return internalError();
  }
}
