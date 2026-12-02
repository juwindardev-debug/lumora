import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { can, homeForRole, type Permission, type Role } from "@/lib/auth/permissions";
import { db } from "@/lib/db";
import { vendors, type Vendor } from "@/lib/db/schema";

export async function getSession() {
  return auth();
}

/** Require an authenticated user (any role). Redirects to /login otherwise. */
export async function requireUser(callbackUrl?: string) {
  const session = await auth();
  if (!session?.user) {
    const url = callbackUrl
      ? `/login?callbackUrl=${encodeURIComponent(callbackUrl)}`
      : "/login";
    redirect(url);
  }
  return session;
}

/** Require one of the given roles. Redirects to the user's home if not allowed. */
export async function requireRole(...roles: Role[]) {
  const session = await requireUser();
  const role = session.user.role as Role;
  if (!roles.includes(role)) {
    redirect(homeForRole(role));
  }
  return session;
}

/** Require a specific permission; redirect to the user's home if lacking. */
export async function requirePermission(permission: Permission) {
  const session = await requireUser();
  const role = session.user.role as Role;
  if (!can(role, permission)) {
    redirect(`${homeForRole(role)}?forbidden=1`);
  }
  return session;
}

/**
 * Require an active vendor and return its vendor row.
 *
 * This is DB-backed (not JWT-role based) on purpose: a vendor may have just
 * been approved by an admin, so the JWT role can still say "customer" until
 * the next login. Checking the vendor row keeps access correct in real time.
 * - users without a store are sent to the apply flow,
 * - non-active stores are sent to the "pending approval" screen.
 */
export async function requireActiveVendor(): Promise<{
  session: Awaited<ReturnType<typeof requireUser>>;
  vendor: Vendor;
}> {
  const session = await requireUser("/vendor");
  const [vendor] = await db
    .select()
    .from(vendors)
    .where(eq(vendors.userId, session.user.id))
    .limit(1);

  if (!vendor) redirect("/sell");
  if (vendor.status !== "active") redirect("/sell/pending");
  return { session, vendor };
}
