/**
 * Vendor product service (server-only). All mutations are scoped by vendorId so
 * a vendor can only touch its own products (ownership enforced in the WHERE).
 */
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { categories, products } from "@/lib/db/schema";

export interface VendorProductRow {
  id: string;
  name: string;
  slug: string;
  priceCents: number;
  stock: number;
  isActive: boolean;
  imageUrl: string | null;
  categoryId: string | null;
  categoryName: string | null;
  createdAt: Date;
}

export async function listVendorProducts(vendorId: string): Promise<VendorProductRow[]> {
  return db
    .select({
      id: products.id,
      name: products.name,
      slug: products.slug,
      priceCents: products.priceCents,
      stock: products.stock,
      isActive: products.isActive,
      imageUrl: products.imageUrl,
      categoryId: products.categoryId,
      categoryName: categories.name,
      createdAt: products.createdAt,
    })
    .from(products)
    .leftJoin(categories, eq(categories.id, products.categoryId))
    .where(eq(products.vendorId, vendorId))
    .orderBy(desc(products.createdAt));
}

export async function getVendorProduct(vendorId: string, productId: string) {
  const [row] = await db
    .select()
    .from(products)
    .where(and(eq(products.id, productId), eq(products.vendorId, vendorId)))
    .limit(1);
  return row ?? null;
}

/** Unique product slug within a vendor. */
export async function uniqueProductSlug(vendorId: string, base: string): Promise<string> {
  const root = base || "produk";
  const existing = await db
    .select({ slug: products.slug })
    .from(products)
    .where(and(eq(products.vendorId, vendorId), sql`${products.slug} LIKE ${root + "%"}`));
  const taken = new Set(existing.map((r) => r.slug));
  if (!taken.has(root)) return root;
  let i = 2;
  while (taken.has(`${root}-${i}`)) i += 1;
  return `${root}-${i}`;
}

export async function createVendorProduct(
  vendorId: string,
  values: {
    name: string;
    description: string | null;
    priceCents: number;
    stock: number;
    categoryId: string | null;
    imageUrl: string | null;
  },
  slug: string,
) {
  const [row] = await db
    .insert(products)
    .values({ vendorId, slug, ...values })
    .returning({ id: products.id, slug: products.slug });
  return row;
}

export async function updateVendorProduct(
  vendorId: string,
  productId: string,
  values: {
    name: string;
    description: string | null;
    priceCents: number;
    stock: number;
    categoryId: string | null;
    imageUrl: string | null;
  },
) {
  const [row] = await db
    .update(products)
    .set({ ...values, updatedAt: new Date() })
    .where(and(eq(products.id, productId), eq(products.vendorId, vendorId)))
    .returning({ id: products.id });
  return row ?? null;
}

export async function setVendorProductActive(
  vendorId: string,
  productId: string,
  isActive: boolean,
) {
  const [row] = await db
    .update(products)
    .set({ isActive, updatedAt: new Date() })
    .where(and(eq(products.id, productId), eq(products.vendorId, vendorId)))
    .returning({ id: products.id });
  return row ?? null;
}

export async function deleteVendorProduct(vendorId: string, productId: string) {
  const [row] = await db
    .delete(products)
    .where(and(eq(products.id, productId), eq(products.vendorId, vendorId)))
    .returning({ id: products.id });
  return row ?? null;
}

/** All categories (for the product form select). */
export async function listAllCategories() {
  return db
    .select({ id: categories.id, name: categories.name, slug: categories.slug })
    .from(categories)
    .orderBy(categories.name);
}
