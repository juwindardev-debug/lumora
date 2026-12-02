import { describe, it, expect } from "vitest";
import { can, isRole, homeForRole, permissionsFor, ROLES } from "@/lib/auth/permissions";

describe("permissions", () => {
  it("customer can apply to sell, review, manage wishlist — but not manage products", () => {
    expect(can("customer", "vendor:apply")).toBe(true);
    expect(can("customer", "review:write")).toBe(true);
    expect(can("customer", "wishlist:manage")).toBe(true);
    expect(can("customer", "product:manage")).toBe(false);
    expect(can("customer", "vendor:approve")).toBe(false);
  });

  it("vendor can manage own products/orders/payouts but not approve vendors", () => {
    expect(can("vendor", "product:manage")).toBe(true);
    expect(can("vendor", "order:manage")).toBe(true);
    expect(can("vendor", "payout:read")).toBe(true);
    expect(can("vendor", "vendor:approve")).toBe(false);
    expect(can("vendor", "platform:read")).toBe(false);
  });

  it("admin can approve vendors and read platform metrics but cannot manage products directly", () => {
    expect(can("admin", "vendor:approve")).toBe(true);
    expect(can("admin", "category:manage")).toBe(true);
    expect(can("admin", "order:read:all")).toBe(true);
    expect(can("admin", "platform:read")).toBe(true);
    expect(can("admin", "product:manage")).toBe(false);
  });

  it("null/undefined roles have no permissions", () => {
    expect(can(null, "vendor:apply")).toBe(false);
    expect(can(undefined, "platform:read")).toBe(false);
  });

  it("isRole narrows valid role strings", () => {
    for (const r of ROLES) expect(isRole(r)).toBe(true);
    expect(isRole("owner")).toBe(false);
    expect(isRole("")).toBe(false);
  });

  it("homeForRole routes each role to its landing page", () => {
    expect(homeForRole("admin")).toBe("/admin");
    expect(homeForRole("vendor")).toBe("/vendor");
    expect(homeForRole("customer")).toBe("/account/orders");
  });

  it("permissionsFor returns a stable set", () => {
    expect(permissionsFor("admin")).toContain("vendor:approve");
    expect(permissionsFor("customer")).not.toContain("platform:read");
  });
});
