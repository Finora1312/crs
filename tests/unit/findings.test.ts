import { describe, expect, it } from "vitest";
import { generateSyntheticFindings } from "../../src/domain/simulation/findings";

const referenceDate = new Date("2026-01-15T12:00:00.000Z");

describe("synthetic findings generator", () => {
  it("generates identical findings for the same order seed", () => {
    const input = {
      seed: "repeatable-demo-seed",
      tier: "STANDARD" as const,
      walletType: "MULTI" as const,
      referenceDate
    };
    expect(generateSyntheticFindings(input)).toEqual(generateSyntheticFindings(input));
  });

  it("changes generated output when the seed changes", () => {
    const base = {
      tier: "BASIC" as const,
      walletType: "BTC" as const,
      referenceDate
    };
    expect(generateSyntheticFindings({ ...base, seed: "seed-a" }))
      .not.toEqual(generateSyntheticFindings({ ...base, seed: "seed-b" }));
  });

  it("prefixes every identifier with SIM and marks every record synthetic", () => {
    const result = generateSyntheticFindings({
      seed: "safe-synthetic-seed",
      tier: "DEEP",
      walletType: "MULTI",
      referenceDate
    });
    expect(result.findings.length).toBeGreaterThanOrEqual(7);
    for (const finding of result.findings) {
      expect(finding.syntheticIdentifier).toMatch(/^SIM:(BTC|ETH|SOL|TRON):[A-F0-9]+$/);
      expect(finding.isSynthetic).toBe(true);
      expect(finding.recoverabilityScore).toBeGreaterThanOrEqual(18);
      expect(finding.recoverabilityScore).toBeLessThanOrEqual(98);
    }
  });

  it("distinguishes Ethereum ERC-20 USDT from TRON TRC-20 USDT", () => {
    const result = generateSyntheticFindings({
      seed: "network-distinction",
      tier: "DEEP",
      walletType: "MULTI",
      referenceDate
    });
    const ethUsdt = result.findings.find((finding) =>
      finding.assetSymbol === "USDT" && finding.network.includes("ERC-20"));
    const tronUsdt = result.findings.find((finding) =>
      finding.assetSymbol === "USDT" && finding.network.includes("TRC-20"));
    expect(ethUsdt?.chain).toBe("ETH");
    expect(tronUsdt?.chain).toBe("TRON");
  });

  it("returns an integer total in USD cents", () => {
    const result = generateSyntheticFindings({
      seed: "integer-cent-values",
      tier: "STANDARD",
      walletType: "BTC",
      referenceDate
    });
    expect(Number.isInteger(result.totalFoundCents)).toBe(true);
    expect(result.totalFoundCents).toBe(
      result.findings.reduce((sum, finding) => sum + finding.balanceUsdCents, 0)
    );
  });
});
