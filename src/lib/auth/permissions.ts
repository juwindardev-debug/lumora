/**
 * RBAC — single source of truth for Lumora roles & permissions.
 * Roles: customer, vendor, admin. Mirrors docs/02-architecture.md.
 *
 * Route-level access is driven by role (see middleware); fine-grained
 * capabilities below let pages/actions gate individual operations. Vendor
 * ownership scoping (a vendor may only touch its own products/orders) is
 * enforced at the service/action layer, not here.
 */
export const ROLES = ["customer", "vendor", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = [
  "vendor:apply", // a customer applies to become a vendor
  "review:write", // leave a product review after purchase
  "wishlist:manage", // manage own wishlist
  "product:manage", // vendor: CRUD own products
  "order:manage", // vendor: update own sub-orders
  "payout:read", // vendor: view own revenue & payouts
  "vendor:approve", // admin: approve/suspend vendors
  "category:manage", // admin: manage categories
  "order:read:all", // admin: monitor all orders
  "platform:read", // admin: GMV & platform commission
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  customer: ["vendor:apply", "review:write", "wishlist:manage"],
  vendor: ["product:manage", "order:manage", "payout:read", "review:write", "wishlist:manage"],
  admin: ["vendor:approve", "category:manage", "order:read:all", "platform:read"],
};

export function can(role: Role | null | undefined, permission: Permission): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function permissionsFor(role: Role): readonly Permission[] {
  return ROLE_PERMISSIONS[role] ?? [];
}

export function isRole(value: string): value is Role {
  return (ROLES as readonly string[]).includes(value);
}

/** Default landing route for a role after login. */
export function homeForRole(role: Role): string {
  switch (role) {
    case "admin":
      return "/admin";
    case "vendor":
      return "/vendor";
    default:
      return "/account/orders";
  }
}
