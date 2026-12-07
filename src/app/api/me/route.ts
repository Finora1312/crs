import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/auth";
import { prisma } from "@/server/db";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ user: null, unreadNotifications: 0 }, { status: 401 });
  }

  const unreadNotifications = await prisma.notification.count({
    where: { userId: user.id, readAt: null },
  });

  return NextResponse.json({ user, unreadNotifications });
}
