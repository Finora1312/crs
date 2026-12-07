import { describe, expect, it } from "vitest";
import { CANONICAL_SIMULATION_DISCLAIMER } from "../../src/domain/disclaimer";

describe("canonical simulation disclosure", () => {
  it("clearly states no blockchain or wallet access and no cryptocurrency recovery", () => {
    expect(CANONICAL_SIMULATION_DISCLAIMER).toContain("No blockchain was queried");
    expect(CANONICAL_SIMULATION_DISCLAIMER).toContain("no wallet was accessed");
    expect(CANONICAL_SIMULATION_DISCLAIMER).toContain("no cryptocurrency was located or recovered");
    expect(CANONICAL_SIMULATION_DISCLAIMER).toContain("not a recovery service");
  });
});
