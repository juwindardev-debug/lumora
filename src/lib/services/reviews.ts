/**
 * Review service (server-only). A buyer may review a product only after one of
 * their sub-orders containing it is `completed`, and only once per product.
 */
import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { orderItems, orders, products, reviews, subOrders } from "@/lib/db/schema";

export interface ReviewableProduct {
  productId: string;
  productName: string;
  productSlug: string;
  subOrderId: string;
}

/** Products the buyer can still review (completed sub-orders, not yet reviewed). */
export async function listReviewableProducts(userId: string): Promise<ReviewableProduct[]> {
  const rows = await db
    .selectDistinct({
      productId: products.id,
      productName: products.name,
      productSlug: products.slug,
      subOrderId: subOrders.id,
    })
    .from(subOrders)
    .innerJoin(orders, eq(orders.id, subOrders.orderId))
    .innerJoin(orderItems, eq(orderItems.subOrderId, subOrders.id))
    .innerJoin(products, eq(products.id, orderItems.productId))
    .where(and(eq(orders.userId, userId), eq(subOrders.status, "completed")));

  if (rows.length === 0) return [];

  const reviewed = await db
    .select({ productId: reviews.productId })
    .from(reviews)
    .where(
      and(
        eq(reviews.userId, userId),
        inArray(
          reviews.productId,
          rows.map((r) => r.productId),
        ),
      ),
    );
  const reviewedSet = new Set(reviewed.map((r) => r.productId));

  // De-duplicate by product (a product may appear in multiple sub-orders).
  const seen = new Set<string>();
  const out: ReviewableProduct[] = [];
  for (const r of rows) {
    if (reviewedSet.has(r.productId) || seen.has(r.productId)) continue;
    seen.add(r.productId);
    out.push(r);
  }
  return out;
}

export async function hasCompletedOrderForProduct(userId: string, productId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: subOrders.id })
    .from(subOrders)
    .innerJoin(orders, eq(orders.id, subOrders.orderId))
    .innerJoin(orderItems, eq(orderItems.subOrderId, subOrders.id))
    .where(
      and(
        eq(orders.userId, userId),
        eq(subOrders.status, "completed"),
        eq(orderItems.productId, productId),
      ),
    )
    .limit(1);
  return !!row;
}

export async function hasReviewed(userId: string, productId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: reviews.id })
    .from(reviews)
    .where(and(eq(reviews.userId, userId), eq(reviews.productId, productId)))
    .limit(1);
  return !!row;
}

export class ReviewError extends Error {}

export async function createReview(
  userId: string,
  productId: string,
  rating: number,
  body: string | null,
): Promise<void> {
  if (!(await hasCompletedOrderForProduct(userId, productId))) {
    throw new ReviewError("Anda hanya dapat mengulas produk dari pesanan yang sudah selesai.");
  }
  if (await hasReviewed(userId, productId)) {
    throw new ReviewError("Anda sudah mengulas produk ini.");
  }
  await db.insert(reviews).values({ userId, productId, rating, body });
}

/** Average rating + count for a product (helper for UI). */
export async function productRating(productId: string) {
  const [row] = await db
    .select({
      avg: sql<number>`coalesce(avg(${reviews.rating}),0)::float`,
      count: sql<number>`count(*)::int`,
    })
    .from(reviews)
    .where(eq(reviews.productId, productId));
  return row ?? { avg: 0, count: 0 };
}
