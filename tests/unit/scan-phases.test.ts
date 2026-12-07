import { describe, expect, it } from "vitest";
import { getScanPhaseForProgress, SCAN_PHASES } from "../../src/domain/scan-phases";

describe("seven scan phases", () => {
  it("defines seven ordered, contiguous phase ranges", () => {
    expect(SCAN_PHASES).toHaveLength(7);
    expect(SCAN_PHASES[0].start).toBe(0);
    expect(SCAN_PHASES.at(-1)?.end).toBe(100);

    for (let index = 1; index < SCAN_PHASES.length; index += 1) {
      expect(SCAN_PHASES[index].start).toBe(SCAN_PHASES[index - 1].end);
    }
  });

  it.each([
    [0, "INDEX_SNAPSHOT"],
    [9, "INDEX_SNAPSHOT"],
    [10, "ADDRESS_DERIVATION_SWEEP"],
    [31, "ADDRESS_DERIVATION_SWEEP"],
    [32, "LEDGER_RECONCILIATION"],
    [52, "CLUSTER_HEURISTIC_MATCHING"],
    [72, "BALANCE_VERIFICATION"],
    [86, "RECOVERABILITY_SCORING"],
    [96, "REPORT_ASSEMBLY"],
    [100, "REPORT_ASSEMBLY"]
  ] as const)("maps progress %i to phase %s", (progress, expected) => {
    expect(getScanPhaseForProgress(progress).id).toBe(expected);
  });

  it("rejects progress values outside 0-100 and non-integers", () => {
    expect(() => getScanPhaseForProgress(-1)).toThrow(RangeError);
    expect(() => getScanPhaseForProgress(101)).toThrow(RangeError);
    expect(() => getScanPhaseForProgress(12.5)).toThrow(RangeError);
  });
});
