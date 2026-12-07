import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookie } from "@/server/auth";
import { checkSameOrigin } from "@/server/security";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const originError = checkSameOrigin(request);
  if (originError) return originError;
  await clearSessionCookie();
  return NextResponse.json({ success: true });
}
