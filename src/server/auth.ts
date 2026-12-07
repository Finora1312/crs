import "server-only";

import { cookies } from "next/headers";
import { prisma } from "@/server/db";
import {
  signSessionToken,
  verifySessionToken,
  type SessionClaims,
  type SessionRole,
} from "@/server/session-token";

const SESSION_COOKIE = "crs_session";
const SESSION_DURATION_SECONDS = 12 * 60 * 60;

export type { SessionClaims, SessionRole };

export async function setSessionCookie(user: {
  id: string;
  email: string;
  role: SessionRole;
}): Promise<void> {
  const token = await signSessionToken(user);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function getSessionClaims(): Promise<SessionClaims | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  return token ? verifySessionToken(token) : null;
}

export async function getCurrentUser() {
  const claims = await getSessionClaims();
  if (!claims) return null;

  // Reload the user so role changes and deleted accounts take effect immediately.
  return prisma.user.findUnique({
    where: { id: claims.sub },
    select: { id: true, email: true, name: true, role: true, createdAt: true },
  });
}

export async function requireCurrentUser() {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHENTICATED");
  return user;
}

export async function requireAdmin() {
  const user = await requireCurrentUser();
  if (user.role !== "ADMIN") throw new Error("FORBIDDEN");
  return user;
}
