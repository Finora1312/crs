import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { generateSyntheticFindings } from "@/domain/simulation/findings";
import { buildSyntheticReport } from "@/domain/reports/report";
import { prisma } from "@/server/db";
import { transitionOrder } from "@/server/orders/transitions";

export class FinalizeOrderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FinalizeOrderError";
  }
}

export async function finalizeSyntheticOrder(orderId: string) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { findings: true },
    });
    if (!order) throw new FinalizeOrderError("Order not found.");

    if (order.status === "DELIVERED" && order.report) return order;
    if (order.status !== "SCANNING" && order.status !== "ANALYZING" && order.status !== "REPORT_READY") {
      throw new FinalizeOrderError(`Order in state ${order.status} cannot be finalized by the scan runner.`);
    }

    if (!order.report) {
      if (order.status === "REPORT_READY") {
        throw new FinalizeOrderError("Report-ready state is missing its report payload.");
      }

      const generated = generateSyntheticFindings({
        seed: order.seed,
        tier: order.tier,
        walletType: order.walletType,
        referenceDate: order.createdAt,
      });

      // Regeneration is performed inside this transaction, so a failed report build cannot leave partial findings.
      await tx.finding.deleteMany({ where: { orderId: order.id } });
      await tx.finding.createMany({
        data: generated.findings.map((finding) => ({
          orderId: order.id,
          chain: finding.chain,
          assetSymbol: finding.assetSymbol,
          network: finding.network,
          syntheticIdentifier: finding.syntheticIdentifier,
          nativeBalance: finding.nativeBalance,
          nativePriceUsdCents: finding.nativePriceUsdCents,
          balanceUsdCents: finding.balanceUsdCents,
          transactionCount: finding.transactionCount,
          lastActivityAt: finding.lastActivityAt,
          recoverabilityScore: finding.recoverabilityScore,
          status: finding.status,
          notes: finding.notes,
          isSynthetic: true,
        })),
      });

      const storedFindings = await tx.finding.findMany({
        where: { orderId: order.id },
        orderBy: { balanceUsdCents: "desc" },
      });
      const finishedAt = order.finishedAt ?? new Date();
      const report = buildSyntheticReport(
        { ...order, finishedAt },
        storedFindings,
      );

      await tx.order.update({
        where: { id: order.id },
        data: {
          progress: 100,
          currentPhase: "Report assembly",
          finishedAt,
          totalFoundCents: generated.totalFoundCents,
          findingCount: generated.findings.length,
          report: report as Prisma.InputJsonValue,
        },
      });
    }

    const latest = await tx.order.findUniqueOrThrow({ where: { id: order.id }, select: { status: true } });
    if (latest.status === "SCANNING") {
      await transitionOrder(tx, {
        orderId: order.id,
        to: "ANALYZING",
        actorRole: "SYSTEM",
        reason: "All seven simulated phases have reached completion.",
      });
    }
    const afterAnalysis = await tx.order.findUniqueOrThrow({ where: { id: order.id }, select: { status: true } });
    if (afterAnalysis.status === "ANALYZING") {
      await transitionOrder(tx, {
        orderId: order.id,
        to: "REPORT_READY",
        actorRole: "SYSTEM",
        reason: "Synthetic findings and report payload were stored.",
      });
    }
    const afterReport = await tx.order.findUniqueOrThrow({ where: { id: order.id }, select: { status: true } });
    if (afterReport.status === "REPORT_READY") {
      await transitionOrder(tx, {
        orderId: order.id,
        to: "DELIVERED",
        actorRole: "SYSTEM",
        reason: "The synthetic report is available to the customer.",
      });
    }

    return tx.order.findUniqueOrThrow({
      where: { id: order.id },
      include: {
        findings: { orderBy: { balanceUsdCents: "desc" } },
        events: { orderBy: { createdAt: "asc" } },
      },
    });
  });
}
