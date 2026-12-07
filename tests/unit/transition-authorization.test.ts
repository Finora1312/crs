import { describe, expect, it } from "vitest";
import {
  assertTransitionActor,
  IllegalTransitionError,
  TransitionAuthorizationError,
} from "../../src/server/orders/transitions";

describe("order transition authorization", () => {
  it("allows a customer to cancel a case before scanning", () => {
    expect(() => assertTransitionActor("AWAITING_PAYMENT", "CANCELLED", "CUSTOMER")).not.toThrow();
    expect(() => assertTransitionActor("QUEUED", "CANCELLED", "CUSTOMER")).not.toThrow();
  });

  it("does not allow a customer to cancel once scanning has started", () => {
    expect(() => assertTransitionActor("SCANNING", "CANCELLED", "CUSTOMER"))
      .toThrow(TransitionAuthorizationError);
  });

  it("requires a reason for an administrator's manual transition", () => {
    expect(() => assertTransitionActor("SCANNING", "FAILED", "ADMIN"))
      .toThrow(TransitionAuthorizationError);
    expect(() => assertTransitionActor("SCANNING", "FAILED", "ADMIN", "Runner did not advance"))
      .not.toThrow();
  });

  it("does not allow the system to issue a refund", () => {
    expect(() => assertTransitionActor("DELIVERED", "REFUNDED", "SYSTEM"))
      .toThrow(TransitionAuthorizationError);
  });

  it("rejects state jumps not listed in the lifecycle", () => {
    expect(() => assertTransitionActor("SUBMITTED", "DELIVERED", "ADMIN", "Manual override"))
      .toThrow(IllegalTransitionError);
  });
});
