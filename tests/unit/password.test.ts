import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";

describe("password hashing (Argon2id)", () => {
  it("produces a PHC-encoded Argon2id hash and verifies the correct password", async () => {
    const hash = await hashPassword("Password123!");
    expect(hash.startsWith("$argon2id$")).toBe(true);
    expect(await verifyPassword("Password123!", hash)).toBe(true);
  });

  it("rejects a wrong password", async () => {
    const hash = await hashPassword("Password123!");
    expect(await verifyPassword("wrong-password", hash)).toBe(false);
  });

  it("produces different salts (hashes differ for same password)", async () => {
    const [a, b] = await Promise.all([hashPassword("same"), hashPassword("same")]);
    expect(a).not.toBe(b);
  });

  it("verifyPassword returns false on a malformed hash instead of throwing", async () => {
    expect(await verifyPassword("x", "not-a-hash")).toBe(false);
  });
});
