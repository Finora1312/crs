export const SCAN_PHASES = [
  { id: "INDEX_SNAPSHOT", label: "Chain index snapshot", start: 0, end: 10 },
  { id: "ADDRESS_DERIVATION_SWEEP", label: "Address derivation sweep", start: 10, end: 32 },
  { id: "LEDGER_RECONCILIATION", label: "Ledger reconciliation", start: 32, end: 52 },
  { id: "CLUSTER_HEURISTIC_MATCHING", label: "Cluster and heuristic matching", start: 52, end: 72 },
  { id: "BALANCE_VERIFICATION", label: "Balance verification", start: 72, end: 86 },
  { id: "RECOVERABILITY_SCORING", label: "Recoverability scoring", start: 86, end: 96 },
  { id: "REPORT_ASSEMBLY", label: "Report assembly", start: 96, end: 100 }
] as const;

export type ScanPhaseId = (typeof SCAN_PHASES)[number]["id"];

export function getScanPhaseForProgress(progress: number): (typeof SCAN_PHASES)[number] {
  if (!Number.isInteger(progress) || progress < 0 || progress > 100) {
    throw new RangeError("Scan progress must be an integer between 0 and 100.");
  }

  return SCAN_PHASES.find((phase, index) =>
    progress >= phase.start && (progress < phase.end || index === SCAN_PHASES.length - 1)
  )!;
}
