import { NextResponse, type NextRequest } from "next/server";

export function checkSameOrigin(request: NextRequest): NextResponse | null {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site") {
    return NextResponse.json({ error: "Cross-site requests are not accepted." }, { status: 403 });
  }

  const origin = request.headers.get("origin");
  if (!origin) {
    return NextResponse.json({ error: "A same-origin request is required." }, { status: 403 });
  }

  let expectedOrigin: string;
  try {
    expectedOrigin = new URL(process.env.APP_URL ?? "http://localhost:3000").origin;
  } catch {
    return NextResponse.json({ error: "Server origin configuration is invalid." }, { status: 500 });
  }

  if (origin !== expectedOrigin) {
    return NextResponse.json({ error: "Cross-origin requests are not accepted." }, { status: 403 });
  }

  return null;
}

export function getClientAddress(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip") || "unknown";
}
