/**
 * Category service (server-only). Admin CRUD; slugs are unique.
 */
import { asc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { categories, products } from "@/lib/db/schema";

export interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  productCount: number;
}

export async function listCategoriesWithCounts(): Promise<CategoryRow[]> {
  return db
    .select({
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
      productCount: sql<number>`count(${products.id})::int`,
    })
    .from(categories)
    .leftJoin(products, eq(products.categoryId, categories.id))
    .groupBy(categories.id, categories.name, categories.slug)
    .orderBy(asc(categories.name));
}

export async function uniqueCategorySlug(base: string, ignoreId?: string): Promise<string> {
  const root = base || "kategori";
  const rows = await db
    .select({ id: categories.id, slug: categories.slug })
    .from(categories)
    .where(sql`${categories.slug} LIKE ${root + "%"}`);
  const taken = new Set(rows.filter((r) => r.id !== ignoreId).map((r) => r.slug));
  if (!taken.has(root)) return root;
  let i = 2;
  while (taken.has(`${root}-${i}`)) i += 1;
  return `${root}-${i}`;
}

export async function createCategory(name: string, slug: string) {
  const [row] = await db.insert(categories).values({ name, slug }).returning({ id: categories.id });
  return row;
}

export async function renameCategory(id: string, name: string, slug: string) {
  const [row] = await db
    .update(categories)
    .set({ name, slug })
    .where(eq(categories.id, id))
    .returning({ id: categories.id });
  return row ?? null;
}

export async function deleteCategory(id: string) {
  // products.categoryId is ON DELETE set null, so products survive.
  const [row] = await db.delete(categories).where(eq(categories.id, id)).returning({ id: categories.id });
  return row ?? null;
}
