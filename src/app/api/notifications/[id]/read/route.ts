import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/server/auth";
import { prisma } from "@/server/db";
import { checkSameOrigin } from "@/server/security";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, context: RouteContext) {
  const originError = checkSameOrigin(request);
  if (originError) return originError;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await context.params;

  const updated = await prisma.notification.updateMany({
    where: { id, userId: user.id, readAt: null },
    data: { readAt: new Date() }
  });
  if (updated.count === 0) {
    const owned = await prisma.notification.findFirst({ where: { id, userId: user.id }, select: { id: true } });
    if (!owned) return NextResponse.json({ error: "Notification not found." }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
