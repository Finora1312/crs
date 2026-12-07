import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/server/auth";
import { checkSameOrigin } from "@/server/security";
import { prisma } from "@/server/db";

export const runtime = "nodejs";

const profileSchema = z.object({
  name: z.string().trim().min(2).max(80)
}).strict();

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const unreadCount = await prisma.notification.count({
    where: { userId: user.id, readAt: null }
  });
  return NextResponse.json({
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
    unreadCount
  });
}

export async function PATCH(request: NextRequest) {
  const originError = checkSameOrigin(request);
  if (originError) return originError;

  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  let body: unknown;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "The request body must be valid JSON." }, { status: 400 }); }
  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Name must be between 2 and 80 characters." }, { status: 400 });

  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.user.update({
      where: { id: user.id },
      data: { name: parsed.data.name },
      select: { id: true, name: true, email: true, role: true, createdAt: true }
    });
    await tx.auditLog.create({
      data: {
        actorUserId: user.id,
        actorRole: user.role,
        action: "user.profile.updated",
        targetType: "User",
        targetId: user.id,
        metadata: { changedFields: ["name"] }
      }
    });
    return saved;
  });

  return NextResponse.json({ user: updated });
}
