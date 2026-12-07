import { createDeterministicRng } from "./rng";

export type SimWalletType = "BTC" | "ETH" | "SOL" | "MULTI";
export type SimTier = "BASIC" | "STANDARD" | "DEEP";
export type SimFindingChain = "BTC" | "ETH" | "SOL" | "TRON";
export type SimFindingStatus = "CANDIDATE" | "VERIFIED" | "UNRECOVERABLE";

export interface GeneratedFinding {
  chain: SimFindingChain;
  assetSymbol: string;
  network: string;
  syntheticIdentifier: string;
  nativeBalance: string;
  nativePriceUsdCents: number;
  balanceUsdCents: number;
  transactionCount: number;
  lastActivityAt: Date;
  recoverabilityScore: number;
  status: SimFindingStatus;
  notes: string;
  isSynthetic: true;
}

type CandidateSpec = {
  chain: SimFindingChain;
  assetSymbol: string;
  network: string;
  priceCents: number;
  minimum: number;
  maximum: number;
  decimals: number;
};

const candidates: Record<SimWalletType, CandidateSpec[]> = {
  BTC: [
    { chain: "BTC", assetSymbol: "BTC", network: "Bitcoin (synthetic)", priceCents: 6_400_000, minimum: 0.004, maximum: 0.75, decimals: 8 },
  ],
  ETH: [
    { chain: "ETH", assetSymbol: "ETH", network: "Ethereum (synthetic)", priceCents: 310_000, minimum: 0.05, maximum: 4.5, decimals: 8 },
    { chain: "ETH", assetSymbol: "USDT", network: "Ethereum ERC-20 (synthetic)", priceCents: 100, minimum: 50, maximum: 9000, decimals: 2 },
    { chain: "ETH", assetSymbol: "USDT", network: "Ethereum ERC-20 (synthetic)", priceCents: 100, minimum: 50, maximum: 9000, decimals: 2 },
  ],
  SOL: [
    { chain: "SOL", assetSymbol: "SOL", network: "Solana (synthetic)", priceCents: 15_000, minimum: 0.5, maximum: 120, decimals: 6 },
  ],
  MULTI: [
    { chain: "BTC", assetSymbol: "BTC", network: "Bitcoin (synthetic)", priceCents: 6_400_000, minimum: 0.004, maximum: 0.75, decimals: 8 },
    { chain: "ETH", assetSymbol: "ETH", network: "Ethereum (synthetic)", priceCents: 310_000, minimum: 0.05, maximum: 4.5, decimals: 8 },
    { chain: "ETH", assetSymbol: "USDT", network: "Ethereum ERC-20 (synthetic)", priceCents: 100, minimum: 50, maximum: 9000, decimals: 2 },
    { chain: "SOL", assetSymbol: "SOL", network: "Solana (synthetic)", priceCents: 15_000, minimum: 0.5, maximum: 120, decimals: 6 },
    { chain: "TRON", assetSymbol: "USDT", network: "TRON TRC-20 (synthetic)", priceCents: 100, minimum: 50, maximum: 9000, decimals: 2 },
  ],
};

const notes = [
  "Synthetic pattern: dormant sample activity in the demonstration ledger.",
  "Synthetic scenario: simulated outgoing movement marker for training.",
  "Generated sample: illustrative linkage signal, not a real observation.",
  "Synthetic comparison result: no actual chain data was queried.",
  "Training-only scenario: this record is fictional and cannot establish ownership.",
  "Synthetic sample: the displayed score is not a real recovery probability.",
];

const counts: Record<SimTier, readonly [number, number]> = {
  BASIC: [2, 4],
  STANDARD: [4, 7],
  DEEP: [7, 11],
};

function integer(random: () => number, minimum: number, maximum: number): number {
  return Math.floor(random() * (maximum - minimum + 1)) + minimum;
}

function amount(random: () => number, spec: CandidateSpec): number {
  return spec.minimum + random() * (spec.maximum - spec.minimum);
}

function syntheticHex(random: () => number, length = 24): string {
  let value = "";
  for (let index = 0; index < length; index += 1) {
    value += Math.floor(random() * 16).toString(16);
  }
  return value.toUpperCase();
}

export function generateSyntheticFindings(input: {
  seed: string;
  tier: SimTier;
  walletType: SimWalletType;
  referenceDate: Date;
}): { findings: GeneratedFinding[]; totalFoundCents: number } {
  const random = createDeterministicRng(input.seed);
  const [minimumCount, maximumCount] = counts[input.tier];
  const count = integer(random, minimumCount, maximumCount);
  const pool = candidates[input.walletType];

  // A multi-chain DEEP demonstration deliberately includes every configured network/asset
  // family at least once; the remaining generated rows are still selected by the seeded RNG.
  const selectedSpecs: CandidateSpec[] = [];
  if (input.walletType === "MULTI" && input.tier === "DEEP") {
    selectedSpecs.push(...pool);
  }
  while (selectedSpecs.length < count) {
    selectedSpecs.push(pool[integer(random, 0, pool.length - 1)]);
  }
  // Apply a deterministic shuffle so guaranteed coverage does not imply a fixed display order.
  for (let index = selectedSpecs.length - 1; index > 0; index -= 1) {
    const swapIndex = integer(random, 0, index);
    [selectedSpecs[index], selectedSpecs[swapIndex]] = [selectedSpecs[swapIndex], selectedSpecs[index]];
  }

  const findings = selectedSpecs.map((spec): GeneratedFinding => {
    const nativeAmount = amount(random, spec);
    const priceJitter = 0.95 + random() * 0.1;
    const nativePriceUsdCents = Math.round(spec.priceCents * priceJitter);
    const balanceUsdCents = Math.max(0, Math.round(nativeAmount * nativePriceUsdCents));
    const recoverabilityScore = integer(random, 18, 98);
    const status: SimFindingStatus =
      recoverabilityScore >= 70 ? "VERIFIED" :
      recoverabilityScore >= 35 ? "CANDIDATE" : "UNRECOVERABLE";
    const daysAgo = integer(random, 3, 2200);
    const lastActivityAt = new Date(input.referenceDate.getTime() - daysAgo * 86_400_000);

    return {
      chain: spec.chain,
      assetSymbol: spec.assetSymbol,
      network: spec.network,
      syntheticIdentifier: `SIM:${spec.chain}:${syntheticHex(random)}`,
      nativeBalance: nativeAmount.toFixed(spec.decimals),
      nativePriceUsdCents,
      balanceUsdCents,
      transactionCount: integer(random, 1, 340),
      lastActivityAt,
      recoverabilityScore,
      status,
      notes: notes[integer(random, 0, notes.length - 1)],
      isSynthetic: true,
    };
  });

  findings.sort((left, right) => right.balanceUsdCents - left.balanceUsdCents);
  const totalFoundCents = findings.reduce((total, finding) => total + finding.balanceUsdCents, 0);

  return { findings, totalFoundCents };
}
