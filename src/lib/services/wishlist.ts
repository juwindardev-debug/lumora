/**
 * Wishlist service (server-only). One row per (user, product).
 */
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { products, vendors, wishlistItems } from "@/lib/db/schema";

export interface WishlistRow {
  productId: string;
  name: string;
  slug: string;
  priceCents: number;
  imageUrl: string | null;
  vendorName: string;
  vendorSlug: string;
  isActive: boolean;
}

export async function isWishlisted(userId: string, productId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: wishlistItems.id })
    .from(wishlistItems)
    .where(and(eq(wishlistItems.userId, userId), eq(wishlistItems.productId, productId)))
    .limit(1);
  return !!row;
}

/** Toggle and return the new wishlisted state. */
export async function toggleWishlist(userId: string, productId: string): Promise<boolean> {
  const existing = await isWishlisted(userId, productId);
  if (existing) {
    await db
      .delete(wishlistItems)
      .where(and(eq(wishlistItems.userId, userId), eq(wishlistItems.productId, productId)));
    return false;
  }
  await db.insert(wishlistItems).values({ userId, productId });
  return true;
}

export async function removeWishlist(userId: string, productId: string): Promise<void> {
  await db
    .delete(wishlistItems)
    .where(and(eq(wishlistItems.userId, userId), eq(wishlistItems.productId, productId)));
}

export async function listWishlist(userId: string): Promise<WishlistRow[]> {
  return db
    .select({
      productId: products.id,
      name: products.name,
      slug: products.slug,
      priceCents: products.priceCents,
      imageUrl: products.imageUrl,
      vendorName: vendors.name,
      vendorSlug: vendors.slug,
      isActive: products.isActive,
    })
    .from(wishlistItems)
    .innerJoin(products, eq(products.id, wishlistItems.productId))
    .innerJoin(vendors, eq(vendors.id, products.vendorId))
    .where(eq(wishlistItems.userId, userId))
    .orderBy(desc(wishlistItems.createdAt));
}
