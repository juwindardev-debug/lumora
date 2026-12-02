import { describe, it, expect } from "vitest";
import { loginSchema, registerSchema, passwordSchema } from "@/lib/validators/auth";
import { vendorApplySchema, slugify } from "@/lib/validators/vendor";

describe("loginSchema", () => {
  it("accepts a valid email + password", () => {
    const r = loginSchema.safeParse({ email: "a@b.test", password: "secret" });
    expect(r.success).toBe(true);
  });
  it("rejects an invalid email", () => {
    expect(loginSchema.safeParse({ email: "nope", password: "x" }).success).toBe(false);
  });
  it("rejects an empty password", () => {
    expect(loginSchema.safeParse({ email: "a@b.test", password: "" }).success).toBe(false);
  });
});

describe("registerSchema", () => {
  it("accepts valid input and trims the name", () => {
    const r = registerSchema.safeParse({ name: "  Andi  ", email: "andi@x.test", password: "Password123!" });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.name).toBe("Andi");
  });
  it("rejects a short password", () => {
    const r = registerSchema.safeParse({ name: "Andi", email: "andi@x.test", password: "short" });
    expect(r.success).toBe(false);
  });
  it("rejects a 1-char name", () => {
    expect(registerSchema.safeParse({ name: "A", email: "a@b.test", password: "Password123!" }).success).toBe(false);
  });
});

describe("passwordSchema", () => {
  it("enforces min length 8", () => {
    expect(passwordSchema.safeParse("1234567").success).toBe(false);
    expect(passwordSchema.safeParse("12345678").success).toBe(true);
  });
});

describe("vendorApplySchema", () => {
  it("accepts a valid store", () => {
    const r = vendorApplySchema.safeParse({ name: "Atelier Senja", description: "Kerajinan tangan berkualitas." });
    expect(r.success).toBe(true);
  });
  it("rejects a too-short description", () => {
    expect(vendorApplySchema.safeParse({ name: "Toko", description: "pendek" }).success).toBe(false);
  });
});

describe("slugify", () => {
  it("lowercases, hyphenates, strips diacritics and symbols", () => {
    expect(slugify("Atelier Senja")).toBe("atelier-senja");
    expect(slugify("  Bima   Keramik!! ")).toBe("bima-keramik");
    expect(slugify("Café Déjà Vu")).toBe("cafe-deja-vu");
    expect(slugify("---")).toBe("");
  });
  it("caps length at 60 chars", () => {
    expect(slugify("a".repeat(100)).length).toBeLessThanOrEqual(60);
  });
});
