import { describe, it, expect } from "vitest";
import { productFormSchema, productSubmitSchema, toProductValues } from "@/lib/validators/product";

const validNumbers = {
  name: "Kalung Bulan Emas",
  description: "Kalung lapis emas.",
  priceRupiah: 485000,
  stock: 14,
  categoryId: "",
  imageUrl: "",
};

describe("productFormSchema (client, numbers)", () => {
  it("accepts a valid product with numeric fields", () => {
    const r = productFormSchema.safeParse(validNumbers);
    expect(r.success).toBe(true);
  });
  it("rejects a too-short name", () => {
    expect(productFormSchema.safeParse({ ...validNumbers, name: "A" }).success).toBe(false);
  });
  it("rejects negative price/stock and non-integer price", () => {
    expect(productFormSchema.safeParse({ ...validNumbers, priceRupiah: -1 }).success).toBe(false);
    expect(productFormSchema.safeParse({ ...validNumbers, stock: -5 }).success).toBe(false);
    expect(productFormSchema.safeParse({ ...validNumbers, priceRupiah: 10.5 }).success).toBe(false);
  });
  it("rejects a bad image URL and a non-uuid category", () => {
    expect(productFormSchema.safeParse({ ...validNumbers, imageUrl: "not-a-url" }).success).toBe(false);
    expect(productFormSchema.safeParse({ ...validNumbers, categoryId: "abc" }).success).toBe(false);
    expect(productFormSchema.safeParse({ ...validNumbers, imageUrl: "https://x.test/a.png" }).success).toBe(true);
  });
});

describe("productSubmitSchema (server, coerces strings)", () => {
  it("coerces numeric strings from FormData", () => {
    const r = productSubmitSchema.safeParse({ ...validNumbers, priceRupiah: "485000", stock: "14" });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.priceRupiah).toBe(485000);
      expect(r.data.stock).toBe(14);
    }
  });
  it("rejects non-numeric price", () => {
    expect(productSubmitSchema.safeParse({ ...validNumbers, priceRupiah: "abc" }).success).toBe(false);
  });
});

describe("toProductValues", () => {
  it("converts rupiah to cents and empty optionals to null", () => {
    const r = productFormSchema.parse(validNumbers);
    const values = toProductValues(r);
    expect(values.priceCents).toBe(48_500_000);
    expect(values.categoryId).toBeNull();
    expect(values.imageUrl).toBeNull();
    expect(values.description).toBe("Kalung lapis emas.");
  });
  it("trims whitespace-only description to null", () => {
    const r = productFormSchema.parse({ ...validNumbers, description: "   " });
    expect(toProductValues(r).description).toBeNull();
  });
});
