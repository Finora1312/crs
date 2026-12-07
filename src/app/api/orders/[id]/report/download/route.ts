import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/server/auth";
import { prisma } from "@/server/db";
import { buildSyntheticReport, renderReportHtml } from "@/domain/reports/report";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { id } = await context.params;
  const order = await prisma.order.findUnique({
    where: { id },
    select: { id: true, publicId: true, userId: true, status: true, report: true },
  });
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  if (user.role !== "ADMIN" && order.userId !== user.id) {
    return NextResponse.json({ error: "You do not have permission to download this report." }, { status: 403 });
  }
  if (!order.report || order.status !== "DELIVERED") {
    return NextResponse.json({ error: "The report is not ready yet." }, { status: 409 });
  }

  const report = order.report as unknown as ReturnType<typeof buildSyntheticReport>;
  const format = request.nextUrl.searchParams.get("format");
  const fileStem = order.publicId.replace(/[^A-Z0-9-]/gi, "");

  if (format === "json") {
    return new Response(JSON.stringify(report, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${fileStem}-report.json"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  return new Response(renderReportHtml(report), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `attachment; filename="${fileStem}-report.html"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
