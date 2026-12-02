import { describe, it, expect } from "vitest";
import { reviewSchema } from "@/lib/validators/review";

const pid = "123e4567-e89b-42d3-a456-426614174000";

describe("reviewSchema", () => {
  it("accepts a valid review and coerces rating", () => {
    const r = reviewSchema.safeParse({ productId: pid, rating: "5", body: "Bagus!" });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.rating).toBe(5);
  });
  it("allows an empty body", () => {
    expect(reviewSchema.safeParse({ productId: pid, rating: 4, body: "" }).success).toBe(true);
  });
  it("rejects rating below 1 or above 5", () => {
    expect(reviewSchema.safeParse({ productId: pid, rating: 0 }).success).toBe(false);
    expect(reviewSchema.safeParse({ productId: pid, rating: 6 }).success).toBe(false);
  });
  it("rejects a non-uuid product id", () => {
    expect(reviewSchema.safeParse({ productId: "abc", rating: 5 }).success).toBe(false);
  });
  it("rejects an over-long body", () => {
    expect(reviewSchema.safeParse({ productId: pid, rating: 5, body: "x".repeat(1001) }).success).toBe(false);
  });
});

