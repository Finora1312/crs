import { SignJWT, jwtVerify, type JWTPayload } from "jose";

const SESSION_DURATION_SECONDS = 12 * 60 * 60;
const SESSION_ISSUER = "crs";
const SESSION_AUDIENCE = "crs-web";

export type SessionRole = "CUSTOMER" | "ADMIN";

export interface SessionClaims extends JWTPayload {
  sub: string;
  email: string;
  role: SessionRole;
}

function getSessionSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || new TextEncoder().encode(secret).length < 32) {
    throw new Error("AUTH_SECRET must contain at least 32 bytes.");
  }
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(user: {
  id: string;
  email: string;
  role: SessionRole;
}): Promise<string> {
  return new SignJWT({ email: user.email, role: user.role })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(user.id)
    .setIssuer(SESSION_ISSUER)
    .setAudience(SESSION_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(getSessionSecret());
}

export async function verifySessionToken(token: string): Promise<SessionClaims | null> {
  try {
    const { payload } = await jwtVerify(token, getSessionSecret(), {
      algorithms: ["HS256"],
      issuer: SESSION_ISSUER,
      audience: SESSION_AUDIENCE,
    });
    if (
      typeof payload.sub !== "string" ||
      typeof payload.email !== "string" ||
      (payload.role !== "CUSTOMER" && payload.role !== "ADMIN")
    ) {
      return null;
    }
    return payload as SessionClaims;
  } catch {
    return null;
  }
}
