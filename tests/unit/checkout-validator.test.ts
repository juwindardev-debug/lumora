import { describe, it, expect } from "vitest";
import { checkoutSchema } from "@/lib/validators/checkout";

const valid = {
  recipient: "Andi Pembeli",
  phone: "081200000001",
  line1: "Jl. Cendana No. 12",
  city: "Jakarta Pusat",
  postalCode: "10310",
  paymentMethod: "qris" as const,
};

describe("checkoutSchema", () => {
  it("accepts a valid payload", () => {
    expect(checkoutSchema.safeParse(valid).success).toBe(true);
  });
  it("allows an empty postal code", () => {
    expect(checkoutSchema.safeParse({ ...valid, postalCode: "" }).success).toBe(true);
  });
  it("rejects an invalid payment method", () => {
    expect(checkoutSchema.safeParse({ ...valid, paymentMethod: "cash" }).success).toBe(false);
  });
  it("rejects a phone with letters", () => {
    expect(checkoutSchema.safeParse({ ...valid, phone: "abc123" }).success).toBe(false);
  });
  it("rejects a too-short address", () => {
    expect(checkoutSchema.safeParse({ ...valid, line1: "Jl" }).success).toBe(false);
  });
});
