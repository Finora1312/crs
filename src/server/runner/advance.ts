import "server-only";

import { SCAN_PHASES, getScanPhaseForProgress } from "@/domain/scan-phases";
import { prisma } from "@/server/db";
import { finalizeSyntheticOrder } from "@/server/simulation/finalize-order";
import { transitionOrder } from "@/server/orders/transitions";

function getScanDurationMs(): number {
  const raw = Number(process.env.SIM_DURATION_MS ?? "60000");
  if (!Number.isInteger(raw) || raw < 1000 || raw > 24 * 60 * 60 * 1000) {
    throw new Error("SIM_DURATION_MS must be an integer between 1000 and 86400000.");
  }
  return raw;
}

async function startQueuedOrder(orderId: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const updated = await tx.order.updateMany({
      where: { id: orderId, status: "QUEUED" },
      data: {
        progress: 0,
        currentPhase: SCAN_PHASES[0].label,
        startedAt: new Date(),
      },
    });
    if (updated.count !== 1) return;

    await transitionOrder(tx, {
      orderId,
      to: "SCANNING",
      actorRole: "SYSTEM",
      reason: "Runner picked up the queued case.",
    });
    await tx.orderEvent.create({
      data: {
        orderId,
        type: "PHASE",
        message: `Scan phase started: ${SCAN_PHASES[0].label}.`,
        payload: {
          phaseId: SCAN_PHASES[0].id,
          start: SCAN_PHASES[0].start,
          end: SCAN_PHASES[0].end,
          progress: 0,
        },
      },
    });
  });
}

async function advanceActiveOrder(orderId: string): Promise<void> {
  const durationMs = getScanDurationMs();
  const result = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      select: { id: true, status: true, progress: true, startedAt: true },
    });
    if (!order || (order.status !== "SCANNING" && order.status !== "ANALYZING")) {
      return { shouldFinalize: false };
    }

    const startedAt = order.startedAt ?? new Date();
    const progress = Math.max(0, Math.min(100, Math.floor(((Date.now() - startedAt.getTime()) / durationMs) * 100)));
    const phase = getScanPhaseForProgress(progress);

    const crossedPhases = SCAN_PHASES.filter((candidate) =>
      candidate.start > order.progress && candidate.start <= progress
    );

    await tx.order.update({
      where: { id: order.id },
      data: {
        startedAt,
        progress,
        currentPhase: phase.label,
      },
    });

    for (const candidate of crossedPhases) {
      await tx.orderEvent.create({
        data: {
          orderId: order.id,
          type: "PHASE",
          message: `Scan phase started: ${candidate.label}.`,
          payload: {
            phaseId: candidate.id,
            start: candidate.start,
            end: candidate.end,
            progress,
          },
        },
      });
    }

    if (order.status === "SCANNING" && progress >= 96) {
      await transitionOrder(tx, {
        orderId: order.id,
        to: "ANALYZING",
        actorRole: "SYSTEM",
        reason: "The scan reached the analysis and report assembly phase.",
      });
    }

    return { shouldFinalize: progress >= 100 };
  });

  if (result.shouldFinalize) {
    await finalizeSyntheticOrder(orderId);
  }
}

export async function advanceOrder(orderId: string, status: string): Promise<void> {
  if (status === "QUEUED") {
    await startQueuedOrder(orderId);
    return;
  }
  if (status === "SCANNING" || status === "ANALYZING") {
    await advanceActiveOrder(orderId);
  }
}
