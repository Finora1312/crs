import { describe, expect, it } from "vitest";
import {
  allowedNextStatuses,
  canTransition,
  isTerminalStatus,
  ORDER_STATUSES
} from "../../src/domain/order-status";

describe("order lifecycle", () => {
  it("contains all thirteen approved states", () => {
    expect(ORDER_STATUSES).toHaveLength(13);
  });

  it("allows the standard successful lifecycle path", () => {
    const path = [
      "SUBMITTED", "VALIDATED", "QUOTED", "AWAITING_PAYMENT", "PAID",
      "QUEUED", "SCANNING", "ANALYZING", "REPORT_READY", "DELIVERED"
    ] as const;

    for (let index = 0; index < path.length - 1; index += 1) {
      expect(canTransition(path[index], path[index + 1])).toBe(true);
    }
  });

  it("rejects illegal state jumps", () => {
    expect(canTransition("SUBMITTED", "DELIVERED")).toBe(false);
    expect(canTransition("DELIVERED", "SCANNING")).toBe(false);
    expect(canTransition("CANCELLED", "REFUNDED")).toBe(false);
  });

  it("allows refunds only from paid, delivered or failed states", () => {
    expect(canTransition("PAID", "REFUNDED")).toBe(true);
    expect(canTransition("DELIVERED", "REFUNDED")).toBe(true);
    expect(canTransition("FAILED", "REFUNDED")).toBe(true);
  });

  it("treats cancelled and refunded as terminal", () => {
    expect(isTerminalStatus("CANCELLED")).toBe(true);
    expect(isTerminalStatus("REFUNDED")).toBe(true);
    expect(isTerminalStatus("FAILED")).toBe(false);
    expect(allowedNextStatuses("CANCELLED")).toEqual([]);
  });
});
