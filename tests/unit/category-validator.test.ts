import { describe, it, expect } from "vitest";
import { categorySchema } from "@/lib/validators/category";

describe("categorySchema", () => {
  it("accepts a valid name and trims", () => {
    const r = categorySchema.safeParse({ name: "  Pencahayaan  " });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.name).toBe("Pencahayaan");
  });
  it("rejects a too-short name", () => {
    expect(categorySchema.safeParse({ name: "A" }).success).toBe(false);
  });
  it("rejects an over-long name", () => {
    expect(categorySchema.safeParse({ name: "x".repeat(61) }).success).toBe(false);
  });
});
