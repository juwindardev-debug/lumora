"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { eq, like } from "drizzle-orm";
import { requireRole, requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { users, vendors } from "@/lib/db/schema";
import { vendorApplySchema, slugify } from "@/lib/validators/vendor";
import { logAudit } from "@/lib/services/audit";
import type { ActionResult } from "./types";

const DEFAULT_COMMISSION_BPS = Number(process.env.PLATFORM_COMMISSION_BPS ?? 1000);

/** Ensure a slug is unique by appending -2, -3, … when needed. */
async function uniqueSlug(base: string): Promise<string> {
  const root = base || "toko";
  const existing = await db
    .select({ slug: vendors.slug })
    .from(vendors)
    .where(like(vendors.slug, `${root}%`));
  const taken = new Set(existing.map((r) => r.slug));
  if (!taken.has(root)) return root;
  let i = 2;
  while (taken.has(`${root}-${i}`)) i += 1;
  return `${root}-${i}`;
}

export async function applyVendorAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const session = await requireUser("/sell");
  const role = session.user.role;

  if (role === "vendor") redirect("/vendor");
  if (role === "admin") return { error: "Admin tidak dapat mendaftar sebagai vendor." };

  const parsed = vendorApplySchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Input tidak valid." };

  // One store per user.
  const [existing] = await db
    .select({ id: vendors.id })
    .from(vendors)
    .where(eq(vendors.userId, session.user.id))
    .limit(1);
  if (existing) redirect("/sell/pending");

  const slug = await uniqueSlug(slugify(parsed.data.name));

  const [created] = await db
    .insert(vendors)
    .values({
      userId: session.user.id,
      name: parsed.data.name,
      slug,
      description: parsed.data.description,
      status: "pending",
      commissionBps: DEFAULT_COMMISSION_BPS,
    })
    .returning({ id: vendors.id });

  await logAudit({
    actorId: session.user.id,
    action: "vendor.applied",
    entityType: "vendor",
    entityId: created.id,
    metadata: { to: "pending", slug },
  });

  revalidatePath("/admin/vendors");
  redirect("/sell/pending");
}

/* ------------------------------ admin actions ----------------------------- */

export async function approveVendorAction(vendorId: string): Promise<ActionResult> {
  const session = await requireRole("admin");

  const [vendor] = await db
    .select({ id: vendors.id, userId: vendors.userId, status: vendors.status })
    .from(vendors)
    .where(eq(vendors.id, vendorId))
    .limit(1);
  if (!vendor) return { error: "Vendor tidak ditemukan." };

  await db.update(vendors).set({ status: "active", updatedAt: new Date() }).where(eq(vendors.id, vendorId));
  // Promote the owner to the vendor role so they can access the vendor area.
  await db.update(users).set({ role: "vendor", updatedAt: new Date() }).where(eq(users.id, vendor.userId));

  await logAudit({
    actorId: session.user.id,
    action: "vendor.approved",
    entityType: "vendor",
    entityId: vendorId,
    metadata: { from: vendor.status, to: "active" },
  });

  revalidatePath("/admin/vendors");
  return { success: "Vendor disetujui." };
}

export async function suspendVendorAction(vendorId: string): Promise<ActionResult> {
  const session = await requireRole("admin");

  const [vendor] = await db
    .select({ id: vendors.id, status: vendors.status })
    .from(vendors)
    .where(eq(vendors.id, vendorId))
    .limit(1);
  if (!vendor) return { error: "Vendor tidak ditemukan." };

  await db.update(vendors).set({ status: "suspended", updatedAt: new Date() }).where(eq(vendors.id, vendorId));

  await logAudit({
    actorId: session.user.id,
    action: "vendor.suspended",
    entityType: "vendor",
    entityId: vendorId,
    metadata: { from: vendor.status, to: "suspended" },
  });

  revalidatePath("/admin/vendors");
  return { success: "Vendor ditangguhkan." };
}
