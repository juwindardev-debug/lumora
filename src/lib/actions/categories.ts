"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/session";
import { categorySchema } from "@/lib/validators/category";
import { slugify } from "@/lib/validators/vendor";
import {
  createCategory,
  deleteCategory,
  renameCategory,
  uniqueCategorySlug,
} from "@/lib/services/categories";
import { logAudit } from "@/lib/services/audit";
import type { ActionResult } from "./types";

export async function createCategoryAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const session = await requireRole("admin");
  const parsed = categorySchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Input tidak valid." };

  const slug = await uniqueCategorySlug(slugify(parsed.data.name));
  const row = await createCategory(parsed.data.name, slug);
  await logAudit({
    actorId: session.user.id,
    action: "category.created",
    entityType: "category",
    entityId: row.id,
    metadata: { slug },
  });
  revalidatePath("/admin/categories");
  return { success: "Kategori ditambahkan." };
}

export async function renameCategoryAction(
  id: string,
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const session = await requireRole("admin");
  const parsed = categorySchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Input tidak valid." };

  const slug = await uniqueCategorySlug(slugify(parsed.data.name), id);
  const row = await renameCategory(id, parsed.data.name, slug);
  if (!row) return { error: "Kategori tidak ditemukan." };
  await logAudit({
    actorId: session.user.id,
    action: "category.updated",
    entityType: "category",
    entityId: id,
    metadata: { slug },
  });
  revalidatePath("/admin/categories");
  return { success: "Kategori diperbarui." };
}

export async function deleteCategoryAction(id: string): Promise<ActionResult> {
  const session = await requireRole("admin");
  const row = await deleteCategory(id);
  if (!row) return { error: "Kategori tidak ditemukan." };
  await logAudit({
    actorId: session.user.id,
    action: "category.deleted",
    entityType: "category",
    entityId: id,
  });
  revalidatePath("/admin/categories");
  return { success: "Kategori dihapus." };
}
