import { describe, expect, it } from "vitest";
import { buildSyntheticReport, escapeHtml, renderReportHtml } from "../../src/domain/reports/report";
import { CANONICAL_SIMULATION_DISCLAIMER } from "../../src/domain/disclaimer";

const order = {
  publicId: "CRS-SIM-123ABC",
  tier: "BASIC",
  walletType: "BTC",
  incidentType: "OTHER",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  finishedAt: new Date("2026-01-01T00:01:00.000Z")
};
const findings = [{
  id: "finding-1",
  chain: "BTC",
  assetSymbol: "BTC",
  network: "Bitcoin (synthetic)",
  syntheticIdentifier: "SIM:BTC:DEADBEEF",
  nativeBalance: "0.01000000",
  balanceUsdCents: 640000,
  transactionCount: 12,
  lastActivityAt: new Date("2025-01-01T00:00:00.000Z"),
  recoverabilityScore: 80,
  status: "VERIFIED",
  notes: "Synthetic only.",
  isSynthetic: true
}];

describe("synthetic report builder", () => {
  it("includes the exact canonical simulation disclaimer", () => {
    const report = buildSyntheticReport(order, findings);
    expect(report.disclaimer).toBe(CANONICAL_SIMULATION_DISCLAIMER);
    expect(report.isSynthetic).toBe(true);
  });

  it("summarizes the counts and values from the supplied findings", () => {
    const report = buildSyntheticReport(order, findings);
    expect(report.summary).toMatchObject({
      findingCount: 1,
      totalFoundCents: 640000,
      verifiedCount: 1,
      verifiedValueCents: 640000,
      candidateCount: 0,
      unrecoverableCount: 0
    });
  });

  it("escapes HTML-special characters before interpolation", () => {
    expect(escapeHtml('<img src=x onerror="alert(1)">'))
      .toBe("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
  });

  it("renders a standalone HTML report with a highlighted disclaimer and SIM identifier", () => {
    const html = renderReportHtml(buildSyntheticReport(order, findings));
    expect(html).toContain("<!doctype html>");
    expect(html).toContain("class=\"notice\"");
    expect(html).toContain(CANONICAL_SIMULATION_DISCLAIMER);
    expect(html).toContain("SIM:BTC:DEADBEEF");
    expect(html).not.toContain("<img src=x");
  });
});
