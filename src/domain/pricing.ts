export const SCAN_TIERS = ["BASIC", "STANDARD", "DEEP"] as const;
export type ScanTier = (typeof SCAN_TIERS)[number];
export type WalletType = "BTC" | "ETH" | "SOL" | "MULTI";

const BASE_PRICE_CENTS: Record<ScanTier, number> = {
  BASIC: 2_900,
  STANDARD: 7_900,
  DEEP: 19_900
};
const MULTI_CHAIN_MULTIPLIER_BASIS_POINTS = 13_500;

export function calculateQuoteCents(tier: ScanTier, walletType: WalletType): number {
  const baseCents = BASE_PRICE_CENTS[tier];
  return walletType === "MULTI"
    ? Math.round((baseCents * MULTI_CHAIN_MULTIPLIER_BASIS_POINTS) / 10_000)
    : baseCents;
}

export function formatUsd(cents: number): string {
  if (!Number.isSafeInteger(cents)) {
    throw new TypeError("Money must be provided as an integer number of cents.");
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD"
  }).format(cents / 100);
}
