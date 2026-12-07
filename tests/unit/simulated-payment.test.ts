import { describe, expect, it, vi } from "vitest";
import { authorizeSimulatedPayment } from "../../src/server/payments/simulated-payment";

describe("simulated payment adapter", () => {
  it("returns an explicitly synthetic reference on approval", async () => {
    const result = await authorizeSimulatedPayment({ amountCents: 7900, currency: "USD" }, () => 0.9);
    expect(result.approved).toBe(true);
    if (result.approved) expect(result.reference).toMatch(/^SIM-PAY-[A-F0-9]+$/);
  });

  it("can simulate a declined attempt without charging money", async () => {
    vi.stubEnv("PAYMENT_FAIL_RATE", "1");
    const result = await authorizeSimulatedPayment({ amountCents: 7900, currency: "USD" }, () => 0.5);
    expect(result).toEqual({
      approved: false,
      failureCode: "SIMULATED_DECLINE",
      failureMessage: "The simulated authorization was declined. No money was charged.",
    });
    vi.unstubAllEnvs();
  });

  it("rejects an invalid configured failure rate", async () => {
    vi.stubEnv("PAYMENT_FAIL_RATE", "1.5");
    await expect(authorizeSimulatedPayment({ amountCents: 100, currency: "USD" }, () => 0))
      .rejects.toThrow("PAYMENT_FAIL_RATE");
    vi.unstubAllEnvs();
  });
});
