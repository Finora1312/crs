import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/auth";
import { prisma } from "@/server/db";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { id } = await context.params;
  const order = await prisma.order.findUnique({
    where: { id },
    select: { id: true, userId: true, status: true, report: true },
  });
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  if (user.role !== "ADMIN" && order.userId !== user.id) {
    return NextResponse.json({ error: "You do not have permission to access this report." }, { status: 403 });
  }
  if (!order.report || order.status !== "DELIVERED") {
    return NextResponse.json({ error: "The report is not ready yet." }, { status: 409 });
  }
  return NextResponse.json({ report: order.report });
}
