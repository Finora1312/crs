import { describe, expect, it } from "vitest";
import { calculateQuoteCents, formatUsd } from "../../src/domain/pricing";

describe("calculateQuoteCents", () => {
  it.each([
    ["BASIC", 2900],
    ["STANDARD", 7900],
    ["DEEP", 19900]
  ] as const)("returns the fixed %s single-chain quote", (tier, expected) => {
    expect(calculateQuoteCents(tier, "BTC")).toBe(expected);
    expect(calculateQuoteCents(tier, "ETH")).toBe(expected);
    expect(calculateQuoteCents(tier, "SOL")).toBe(expected);
  });

  it("applies the 1.35 multi-chain multiplier using integer cents", () => {
    expect(calculateQuoteCents("BASIC", "MULTI")).toBe(3915);
    expect(calculateQuoteCents("STANDARD", "MULTI")).toBe(10665);
    expect(calculateQuoteCents("DEEP", "MULTI")).toBe(26865);
  });
});

describe("formatUsd", () => {
  it("formats cents as USD", () => {
    expect(formatUsd(10665)).toBe("$106.65");
  });

  it("rejects fractional cents", () => {
    expect(() => formatUsd(10.5)).toThrow(TypeError);
  });
});
