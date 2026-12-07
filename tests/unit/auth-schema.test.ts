import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema } from "../../src/lib/schemas/auth";

describe("authentication input validation", () => {
  it("normalizes whitespace through the register email trim", () => {
    const parsed = registerSchema.parse({
      email: "  demo@example.test ",
      name: "Demo User",
      password: "passphrase123"
    });
    expect(parsed.email).toBe("demo@example.test");
  });

  it("requires a name of at least two characters and a password of at least eight", () => {
    expect(registerSchema.safeParse({
      email: "demo@example.test", name: "D", password: "short"
    }).success).toBe(false);
  });

  it("rejects passwords above the bcrypt-compatible 72-character input limit", () => {
    expect(registerSchema.safeParse({
      email: "demo@example.test",
      name: "Demo User",
      password: "a".repeat(73)
    }).success).toBe(false);
  });

  it("accepts a valid login payload", () => {
    expect(loginSchema.safeParse({
      email: "demo@example.test",
      password: "passphrase123"
    }).success).toBe(true);
  });
});
