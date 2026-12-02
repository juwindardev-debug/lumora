import { describe, it, expect } from "vitest";
import { decide, rateLimit, resetRateLimit } from "@/lib/rate-limit";

describe("rate-limit decide (pure)", () => {
  it("allows under the limit and reports remaining", () => {
    expect(decide(undefined, 3, 1000, 1000)).toEqual({ ok: true, remaining: 2, retryAfterMs: 0 });
    expect(decide({ hits: [1000] }, 3, 1000, 1100)).toEqual({ ok: true, remaining: 1, retryAfterMs: 0 });
  });
  it("rejects at the limit and computes retryAfter", () => {
    const d = decide({ hits: [1000, 1100, 1200] }, 3, 1000, 1300);
    expect(d.ok).toBe(false);
    expect(d.remaining).toBe(0);
    expect(d.retryAfterMs).toBe(700); // window 1000 - (1300-1000)
  });
  it("ignores hits outside the window", () => {
    // only the recent hit counts
    expect(decide({ hits: [0, 5000] }, 2, 1000, 5000).ok).toBe(true);
  });
});

describe("rateLimit (stateful)", () => {
  it("blocks after `limit` calls within the window", () => {
    const key = "test:user";
    resetRateLimit(key);
    expect(rateLimit(key, 2, 60_000).ok).toBe(true);
    expect(rateLimit(key, 2, 60_000).ok).toBe(true);
    expect(rateLimit(key, 2, 60_000).ok).toBe(false);
    resetRateLimit(key);
  });
});
