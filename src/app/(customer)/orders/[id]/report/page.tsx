import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth";
import { prisma } from "@/server/db";
import { formatUsd } from "@/domain/pricing";
import { CANONICAL_SIMULATION_DISCLAIMER } from "@/domain/disclaimer";
import { buildSyntheticReport } from "@/domain/reports/report";

type PageContext = { params: Promise<{ id: string }> };

export default async function ReportPage({ params }: PageContext) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: { findings: { orderBy: { balanceUsdCents: "desc" } } }
  });
  if (!order || (user.role !== "ADMIN" && order.userId !== user.id)) notFound();

  if (!order.report || order.status !== "DELIVERED") {
    return <div className="page-stack narrow-page"><section className="content-card">
      <div className="eyebrow">REPORT STATUS</div><h1>The report is not ready yet</h1>
      <p className="muted-copy">The report becomes available after all seven scan phases have completed.</p>
      <Link className="button button-secondary" href={`/orders/${order.id}`}>Return to case</Link>
    </section></div>;
  }

  const report = order.report as unknown as ReturnType<typeof buildSyntheticReport>;
  return (
    <div className="page-stack">
      <section className="page-heading-row">
        <div><div className="eyebrow">DELIVERED SIMULATION REPORT</div><h1>Case report</h1><p className="mono">{order.publicId} · {order.tier} · {order.walletType}</p></div>
        <div className="button-row">
          <Link className="button button-secondary" href={`/orders/${order.id}`}>Back to case</Link>
          <a className="button button-primary" href={`/api/orders/${order.id}/report/download`}>Download HTML</a>
          <a className="button button-secondary" href={`/api/orders/${order.id}/report/download?format=json`}>Download JSON</a>
        </div>
      </section>
      <section className="report-disclaimer">
        <div className="report-warning-icon">!</div>
        <div><div className="eyebrow">IMPORTANT SIMULATION NOTICE</div><p>{CANONICAL_SIMULATION_DISCLAIMER}</p></div>
      </section>
      <section className="metric-grid report-metrics">
        <article className="metric-card"><span>Findings</span><strong>{report.summary.findingCount}</strong><small>Generated samples</small></article>
        <article className="metric-card"><span>Total synthetic value</span><strong>{formatUsd(report.summary.totalFoundCents)}</strong><small>Illustrative only</small></article>
        <article className="metric-card"><span>Verified samples</span><strong>{report.summary.verifiedCount}</strong><small>{formatUsd(report.summary.verifiedValueCents)} illustrative value</small></article>
        <article className="metric-card"><span>Candidate samples</span><strong>{report.summary.candidateCount}</strong><small>Not real recovery scores</small></article>
      </section>
      <section className="content-card">
        <div className="card-heading"><div><h2>Generated findings</h2><p>Every identifier begins with SIM: and is not a real wallet address.</p></div><span className="step-count">SYNTHETIC DATA</span></div>
        <div className="table-scroll"><table className="data-table report-table">
          <thead><tr><th>Chain / network</th><th>SIM identifier</th><th>Asset / amount</th><th>Illustrative USD</th><th>Transactions</th><th>Score</th><th>Label</th></tr></thead>
          <tbody>{report.findings.map((finding) => <tr key={finding.id}>
            <td>{finding.network}</td><td className="mono">{finding.identifier}</td><td>{finding.assetSymbol} {finding.nativeBalance}</td>
            <td>{formatUsd(finding.balanceUsdCents)}</td><td>{finding.transactionCount}</td><td>{finding.recoverabilityScore}/100</td><td>{finding.status}</td>
          </tr>)}</tbody>
        </table></div>
      </section>
      <section className="content-card">
        <div className="card-heading"><div><h2>Methodology</h2><p>All seven stages are simulated and use no external blockchain sources.</p></div></div>
        <ol className="methodology-list">{report.methodology.map((step, index) => <li key={step}><span>{String(index + 1).padStart(2, "0")}</span>{step}</li>)}</ol>
      </section>
      <p className="report-footnote">Report assembled {new Date(report.generatedAt).toLocaleString("en-US")}. The score is a training value, not a probability that assets can be recovered.</p>
    </div>
  );
}
