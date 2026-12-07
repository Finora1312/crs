import { describe, expect, it } from "vitest";
import { createOrderSchema } from "../../src/lib/schemas/orders";

const validCase = {
  subjectName: "Demo Case",
  contactEmail: "demo@example.test",
  walletType: "BTC",
  incidentType: "OTHER",
  tier: "BASIC",
  consent: true
} as const;

describe("case intake validation", () => {
  it("accepts a valid minimal intake", () => {
    expect(createOrderSchema.safeParse(validCase).success).toBe(true);
  });

  it("requires explicit consent", () => {
    expect(createOrderSchema.safeParse({ ...validCase, consent: false }).success).toBe(false);
  });

  it("rejects unexpected secret fields such as seed phrases or private keys", () => {
    expect(createOrderSchema.safeParse({
      ...validCase,
      seedPhrase: "example secret words"
    }).success).toBe(false);
    expect(createOrderSchema.safeParse({
      ...validCase,
      privateKey: "not-a-real-key"
    }).success).toBe(false);
  });

  it("limits notes and validates the optional incident date", () => {
    expect(createOrderSchema.safeParse({
      ...validCase,
      notes: "x".repeat(2001)
    }).success).toBe(false);
    expect(createOrderSchema.safeParse({
      ...validCase,
      incidentDate: "not-a-date"
    }).success).toBe(false);
  });
});
