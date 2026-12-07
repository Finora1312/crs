import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/server/db";
import { setSessionCookie } from "@/server/auth";
import { loginSchema } from "@/lib/schemas/auth";
import { checkSameOrigin, getClientAddress } from "@/server/security";
import { consumeRateLimit } from "@/server/rate-limit";
import { internalError, unauthorized, validationError } from "@/server/http";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const originError = checkSameOrigin(request);
  if (originError) return originError;

  const limit = consumeRateLimit(`login:${getClientAddress(request)}`, 8, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "The request body must be valid JSON." }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);

  try {
    const email = parsed.data.email.toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
      return unauthorized();
    }

    await prisma.auditLog.create({
      data: {
        actorUserId: user.id,
        actorRole: user.role,
        action: "user.login",
        targetType: "User",
        targetId: user.id,
        metadata: { method: "password" },
      },
    });

    await setSessionCookie({ id: user.id, email: user.email, role: user.role });
    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error("Login failed", error);
    return internalError();
  }
}
