import { beforeEach, describe, expect, it } from "vitest";
import { consumeRateLimit, pruneRateLimitBuckets } from "../../src/server/rate-limit";

describe("process-local rate limiter", () => {
  beforeEach(() => {
    pruneRateLimitBuckets(Number.MAX_SAFE_INTEGER);
  });

  it("allows up to the configured request count", () => {
    expect(consumeRateLimit("case-a", 2, 1000, 100).allowed).toBe(true);
    expect(consumeRateLimit("case-a", 2, 1000, 100).allowed).toBe(true);
    expect(consumeRateLimit("case-a", 2, 1000, 100).allowed).toBe(false);
  });

  it("resets a bucket after its window expires", () => {
    consumeRateLimit("case-b", 1, 1000, 100);
    expect(consumeRateLimit("case-b", 1, 1000, 1100).allowed).toBe(true);
  });

  it("reports a retry interval in seconds", () => {
    consumeRateLimit("case-c", 1, 2500, 100);
    expect(consumeRateLimit("case-c", 1, 2500, 600)).toEqual({
      allowed: false,
      retryAfterSeconds: 2
    });
  });
});
