import { CANONICAL_SIMULATION_DISCLAIMER } from "@/domain/disclaimer";

type ReportFindingInput = {
  id: string;
  chain: string;
  assetSymbol: string;
  network: string;
  syntheticIdentifier: string;
  nativeBalance: { toString(): string } | string;
  balanceUsdCents: number;
  transactionCount: number;
  lastActivityAt: Date | null;
  recoverabilityScore: number;
  status: string;
  notes: string;
  isSynthetic: boolean;
};

type ReportOrderInput = {
  publicId: string;
  tier: string;
  walletType: string;
  incidentType: string;
  createdAt: Date;
  finishedAt: Date | null;
};

export function buildSyntheticReport(
  order: ReportOrderInput,
  findings: ReportFindingInput[],
) {
  const verified = findings.filter((finding) => finding.status === "VERIFIED");
  const candidates = findings.filter((finding) => finding.status === "CANDIDATE");
  const unrecoverable = findings.filter((finding) => finding.status === "UNRECOVERABLE");

  const perChain = new Map<string, { count: number; totalUsdCents: number; assets: Set<string> }>();
  for (const finding of findings) {
    const current = perChain.get(finding.chain) ?? { count: 0, totalUsdCents: 0, assets: new Set<string>() };
    current.count += 1;
    current.totalUsdCents += finding.balanceUsdCents;
    current.assets.add(finding.assetSymbol);
    perChain.set(finding.chain, current);
  }

  const toReportFinding = (finding: ReportFindingInput) => ({
    id: finding.id,
    chain: finding.chain,
    assetSymbol: finding.assetSymbol,
    network: finding.network,
    identifier: finding.syntheticIdentifier,
    nativeBalance: String(finding.nativeBalance),
    balanceUsdCents: finding.balanceUsdCents,
    transactionCount: finding.transactionCount,
    lastActivityAt: finding.lastActivityAt?.toISOString() ?? null,
    recoverabilityScore: finding.recoverabilityScore,
    status: finding.status,
    notes: finding.notes,
    isSynthetic: finding.isSynthetic,
  });

  return {
    schemaVersion: "1.0",
    generatedAt: (order.finishedAt ?? order.createdAt).toISOString(),
    order: {
      publicId: order.publicId,
      tier: order.tier,
      walletType: order.walletType,
      incidentType: order.incidentType,
    },
    methodology: [
      "Synthetic chain index snapshot",
      "Synthetic address derivation sweep",
      "Synthetic ledger reconciliation",
      "Synthetic cluster and heuristic matching",
      "Synthetic balance verification",
      "Illustrative recoverability scoring",
      "Report assembly",
    ],
    summary: {
      findingCount: findings.length,
      totalFoundCents: findings.reduce((total, finding) => total + finding.balanceUsdCents, 0),
      verifiedCount: verified.length,
      verifiedValueCents: verified.reduce((total, finding) => total + finding.balanceUsdCents, 0),
      candidateCount: candidates.length,
      unrecoverableCount: unrecoverable.length,
    },
    perChain: Array.from(perChain.entries()).map(([chain, value]) => ({
      chain,
      count: value.count,
      totalUsdCents: value.totalUsdCents,
      assets: Array.from(value.assets).sort(),
    })),
    findings: findings.map(toReportFinding),
    nextSteps: [
      "Use this synthetic report to explore the CRS customer and operations workflow.",
      "Review the order event timeline and separate operations audit history.",
      "Do not interpret generated values or scores as real wallet discoveries or recovery probabilities.",
    ],
    disclaimer: CANONICAL_SIMULATION_DISCLAIMER,
    isSynthetic: true,
  };
}

export function escapeHtml(value: unknown): string {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatCents(cents: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
}

export function renderReportHtml(report: ReturnType<typeof buildSyntheticReport>): string {
  const rows = report.findings.map((finding) => `
    <tr>
      <td>${escapeHtml(finding.chain)}</td>
      <td><code>${escapeHtml(finding.identifier)}</code></td>
      <td>${escapeHtml(finding.assetSymbol)} · ${escapeHtml(finding.nativeBalance)}</td>
      <td>${formatCents(finding.balanceUsdCents)}</td>
      <td>${escapeHtml(finding.recoverabilityScore)} / 100</td>
      <td>${escapeHtml(finding.status)}</td>
    </tr>`).join("");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>CRS Simulation Report — ${escapeHtml(report.order.publicId)}</title>
  <style>
    :root{color-scheme:dark;--bg:#0b1411;--panel:#111f1a;--line:#294037;--text:#eaf3ee;--muted:#a0b4a9;--green:#34d399;--amber:#f2c56b}
    *{box-sizing:border-box}body{margin:0;padding:40px 18px;background:var(--bg);color:var(--text);font:14px/1.6 Inter,system-ui,sans-serif}
    main{max-width:1100px;margin:0 auto}.kicker{color:var(--green);font-size:11px;font-weight:800;letter-spacing:.14em}
    h1{margin:8px 0 4px;font-size:32px;letter-spacing:-.04em}.meta{color:var(--muted)}
    .notice{margin:28px 0;padding:18px;border:1px solid #9a6b22;border-radius:12px;background:#2b2110;color:#f4dfb6}
    .notice strong{display:block;margin-bottom:6px;color:var(--amber);letter-spacing:.08em}
    .stats{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:20px 0}
    .stat{padding:16px;border:1px solid var(--line);border-radius:10px;background:var(--panel)}.stat span{display:block;color:var(--muted);font-size:11px}.stat b{display:block;margin-top:5px;font-size:22px}
    .table-wrap{overflow-x:auto;border:1px solid var(--line);border-radius:10px}table{width:100%;border-collapse:collapse;min-width:780px}
    th,td{padding:12px;text-align:left;border-bottom:1px solid var(--line)}th{background:var(--panel);color:var(--muted);font-size:10px;text-transform:uppercase;letter-spacing:.08em}
    code{color:#9fe7c5;font-size:11px;overflow-wrap:anywhere}.subhead{margin-top:30px;font-size:18px}
    .foot{margin-top:32px;color:var(--muted);font-size:11px}
    @media(max-width:700px){body{padding:24px 12px}.stats{grid-template-columns:repeat(2,1fr)}h1{font-size:26px}}
  </style>
</head>
<body>
  <main>
    <div class="kicker">CRS · SYNTHETIC CASE OUTPUT</div>
    <h1>Simulation report</h1>
    <div class="meta">Case ${escapeHtml(report.order.publicId)} · ${escapeHtml(report.order.tier)} · ${escapeHtml(report.order.walletType)}</div>
    <section class="notice"><strong>IMPORTANT SIMULATION NOTICE</strong>${escapeHtml(report.disclaimer)}</section>
    <section class="stats">
      <div class="stat"><span>Findings</span><b>${report.summary.findingCount}</b></div>
      <div class="stat"><span>Total synthetic value</span><b>${formatCents(report.summary.totalFoundCents)}</b></div>
      <div class="stat"><span>Verified samples</span><b>${report.summary.verifiedCount}</b></div>
      <div class="stat"><span>Candidate samples</span><b>${report.summary.candidateCount}</b></div>
    </section>
    <h2 class="subhead">Synthetic findings</h2>
    <div class="table-wrap"><table>
      <thead><tr><th>Network</th><th>Synthetic identifier</th><th>Asset / amount</th><th>Illustrative USD</th><th>Score</th><th>Label</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>
    <h2 class="subhead">Methodology</h2>
    <ol>${report.methodology.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}</ol>
    <p class="foot">Generated by CRS for training and demonstration only. This document contains no real blockchain observations or wallet data.</p>
  </main>
</body>
</html>`;
}
