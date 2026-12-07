import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/server/db";
import { setSessionCookie } from "@/server/auth";
import { registerSchema } from "@/lib/schemas/auth";
import { checkSameOrigin, getClientAddress } from "@/server/security";
import { consumeRateLimit } from "@/server/rate-limit";
import { internalError, validationError } from "@/server/http";
import { ZodError } from "zod";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const originError = checkSameOrigin(request);
  if (originError) return originError;

  const limit = consumeRateLimit(`register:${getClientAddress(request)}`, 5, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "The request body must be valid JSON." }, { status: 400 });
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);

  const email = parsed.data.email.toLowerCase();
  try {
    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: { email, name: parsed.data.name, passwordHash, role: "CUSTOMER" },
        select: { id: true, email: true, name: true, role: true, createdAt: true },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: created.id,
          actorRole: created.role,
          action: "user.register",
          targetType: "User",
          targetId: created.id,
          metadata: { method: "password" },
        },
      });
      return created;
    });

    await setSessionCookie({ id: user.id, email: user.email, role: user.role });
    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    if (error instanceof ZodError) return validationError(error);
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }
    console.error("Registration failed", error);
    return internalError();
  }
}
