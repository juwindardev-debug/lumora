"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireActiveVendor } from "@/lib/auth/session";
import { productSubmitSchema, toProductValues } from "@/lib/validators/product";
import { slugify } from "@/lib/validators/vendor";
import { logAudit } from "@/lib/services/audit";
import {
  createVendorProduct,
  deleteVendorProduct,
  getVendorProduct,
  setVendorProductActive,
  uniqueProductSlug,
  updateVendorProduct,
} from "@/lib/services/vendor-products";
import type { ActionResult } from "./types";

function parseForm(formData: FormData) {
  return productSubmitSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    priceRupiah: formData.get("priceRupiah"),
    stock: formData.get("stock"),
    categoryId: formData.get("categoryId") ?? "",
    imageUrl: formData.get("imageUrl") ?? "",
  });
}

export async function createProductAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const { vendor, session } = await requireActiveVendor();
  const parsed = parseForm(formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Input tidak valid." };

  const values = toProductValues(parsed.data);
  const slug = await uniqueProductSlug(vendor.id, slugify(parsed.data.name));
  const row = await createVendorProduct(vendor.id, values, slug);

  await logAudit({
    actorId: session.user.id,
    action: "product.created",
    entityType: "product",
    entityId: row.id,
    metadata: { vendorId: vendor.id, slug },
  });

  revalidatePath("/vendor/products");
  redirect("/vendor/products?created=1");
}

export async function updateProductAction(
  productId: string,
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const { vendor, session } = await requireActiveVendor();
  const parsed = parseForm(formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Input tidak valid." };

  const existing = await getVendorProduct(vendor.id, productId);
  if (!existing) return { error: "Produk tidak ditemukan." };

  const updated = await updateVendorProduct(vendor.id, productId, toProductValues(parsed.data));
  if (!updated) return { error: "Produk tidak ditemukan." };

  await logAudit({
    actorId: session.user.id,
    action: "product.updated",
    entityType: "product",
    entityId: productId,
    metadata: { vendorId: vendor.id },
  });

  revalidatePath("/vendor/products");
  revalidatePath(`/product/${existing.slug}`);
  redirect("/vendor/products?updated=1");
}

export async function toggleProductActiveAction(
  productId: string,
  isActive: boolean,
): Promise<ActionResult> {
  const { vendor, session } = await requireActiveVendor();
  const row = await setVendorProductActive(vendor.id, productId, isActive);
  if (!row) return { error: "Produk tidak ditemukan." };
  await logAudit({
    actorId: session.user.id,
    action: isActive ? "product.activated" : "product.deactivated",
    entityType: "product",
    entityId: productId,
  });
  revalidatePath("/vendor/products");
  return { success: isActive ? "Produk diaktifkan." : "Produk dinonaktifkan." };
}

export async function deleteProductAction(productId: string): Promise<ActionResult> {
  const { vendor, session } = await requireActiveVendor();
  const row = await deleteVendorProduct(vendor.id, productId);
  if (!row) return { error: "Produk tidak ditemukan." };
  await logAudit({
    actorId: session.user.id,
    action: "product.deleted",
    entityType: "product",
    entityId: productId,
  });
  revalidatePath("/vendor/products");
  return { success: "Produk dihapus." };
}
