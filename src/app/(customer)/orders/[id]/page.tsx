import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth";
import { prisma } from "@/server/db";
import { OrderTracker, type TrackerOrder } from "@/components/orders/order-tracker";

type PageContext = { params: Promise<{ id: string }> };

export default async function OrderDetailPage({ params }: PageContext) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      findings: { orderBy: { balanceUsdCents: "desc" } },
      events: { orderBy: { createdAt: "asc" } }
    }
  });
  if (!order || (user.role !== "ADMIN" && order.userId !== user.id)) notFound();

  const initialOrder: TrackerOrder = {
    id: order.id,
    publicId: order.publicId,
    status: order.status,
    tier: order.tier,
    walletType: order.walletType,
    incidentType: order.incidentType,
    progress: order.progress,
    currentPhase: order.currentPhase,
    quoteAmountCents: order.quoteAmountCents,
    quoteExpiresAt: order.quoteExpiresAt.toISOString(),
    totalFoundCents: order.totalFoundCents,
    findingCount: order.findingCount,
    createdAt: order.createdAt.toISOString(),
    startedAt: order.startedAt?.toISOString() ?? null,
    finishedAt: order.finishedAt?.toISOString() ?? null,
    findings: order.findings.map((item) => ({
      id: item.id,
      chain: item.chain,
      assetSymbol: item.assetSymbol,
      network: item.network,
      syntheticIdentifier: item.syntheticIdentifier,
      nativeBalance: item.nativeBalance.toString(),
      balanceUsdCents: item.balanceUsdCents,
      recoverabilityScore: item.recoverabilityScore,
      status: item.status,
      isSynthetic: item.isSynthetic
    })),
    events: order.events.map((event) => ({
      id: event.id,
      type: event.type,
      message: event.message,
      createdAt: event.createdAt.toISOString()
    }))
  };
  return <OrderTracker initialOrder={initialOrder} />;
}
