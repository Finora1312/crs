import { randomBytes } from "node:crypto";

export type SimulatedAuthorization =
  | { approved: true; reference: string }
  | { approved: false; failureCode: string; failureMessage: string };

function getFailureRate(): number {
  const raw = process.env.PAYMENT_FAIL_RATE ?? "0";
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1) {
    throw new Error("PAYMENT_FAIL_RATE must be a number between 0 and 1.");
  }
  return parsed;
}

export async function authorizeSimulatedPayment(
  _input: { amountCents: number; currency: string },
  random = Math.random,
): Promise<SimulatedAuthorization> {
  // Deliberately simulated. No card data, bank API, or payment processor is used.
  await new Promise((resolve) => setTimeout(resolve, 300));

  if (random() < getFailureRate()) {
    return {
      approved: false,
      failureCode: "SIMULATED_DECLINE",
      failureMessage: "The simulated authorization was declined. No money was charged.",
    };
  }

  return {
    approved: true,
    reference: `SIM-PAY-${randomBytes(8).toString("hex").toUpperCase()}`,
  };
}
