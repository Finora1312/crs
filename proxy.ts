import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken } from "@/server/session-token";

const protectedPrefixes = ["/dashboard", "/orders", "/notifications"];
const adminPrefix = "/admin";

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const needsAuth =
    protectedPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)) ||
    pathname === adminPrefix ||
    pathname.startsWith(`${adminPrefix}/`);

  if (!needsAuth) return NextResponse.next();

  const token = request.cookies.get("crs_session")?.value;
  const claims = token ? await verifySessionToken(token) : null;
  if (!claims) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(login);
  }

  if ((pathname === adminPrefix || pathname.startsWith(`${adminPrefix}/`)) && claims.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/dashboard?error=forbidden", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/orders/:path*", "/notifications/:path*",
    "/profile/:path*", "/admin/:path*"],
};
