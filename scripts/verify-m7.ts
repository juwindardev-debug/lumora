/**
 * M7 verification: reviews (eligibility + once-only), wishlist toggle, rating aggregate.
 * Run: tsx scripts/verify-m7.ts
 */
import "dotenv/config";
import { eq } from "drizzle-orm";
import { db, client } from "../src/lib/db";
import { users } from "../src/lib/db/schema";
import {
  listReviewableProducts,
  createReview,
  hasReviewed,
  productRating,
  ReviewError,
} from "../src/lib/services/reviews";
import { toggleWishlist, isWishlisted } from "../src/lib/services/wishlist";

async function main() {
  const [buyer] = await db.select().from(users).where(eq(users.email, "buyer@lumora.test")).limit(1);
  if (!buyer) throw new Error("buyer missing");

  // Reviews — seed has completed sub-orders, so there should be reviewable products.
  const reviewable = await listReviewableProducts(buyer.id);
  console.log("=== reviews ===");
  console.log(`reviewable products (completed orders): ${reviewable.length}`, reviewable.length > 0 ? "OK" : "FAIL");
  const target = reviewable[0];
  if (target) {
    const before = await productRating(target.productId);
    await createReview(buyer.id, target.productId, 5, "Mantap, sesuai deskripsi.");
    console.log("create review on eligible product: OK");
    console.log("hasReviewed now true:", (await hasReviewed(buyer.id, target.productId)) ? "OK" : "FAIL");
    const after = await productRating(target.productId);
    console.log(`rating count increased ${before.count}->${after.count}:`, after.count === before.count + 1 ? "OK" : "FAIL");

    let dup = false;
    try {
      await createReview(buyer.id, target.productId, 4, "lagi");
    } catch (e) {
      dup = e instanceof ReviewError;
    }
    console.log("duplicate review blocked:", dup ? "OK" : "FAIL");

    const afterList = await listReviewableProducts(buyer.id);
    console.log("reviewed product removed from reviewable list:", afterList.every((r) => r.productId !== target.productId) ? "OK" : "FAIL");
  }

  // Review not from completed order should be blocked.
  let blockedIneligible = false;
  try {
    await createReview(buyer.id, "123e4567-e89b-42d3-a456-426614174000", 5, "x");
  } catch (e) {
    blockedIneligible = e instanceof ReviewError;
  }
  console.log("ineligible product review blocked:", blockedIneligible ? "OK" : "FAIL");

  // Wishlist toggle.
  console.log("\n=== wishlist ===");
  if (target) {
    const on = await toggleWishlist(buyer.id, target.productId);
    console.log("toggle -> on:", on && (await isWishlisted(buyer.id, target.productId)) ? "OK" : "FAIL");
    const off = await toggleWishlist(buyer.id, target.productId);
    console.log("toggle -> off:", !off && !(await isWishlisted(buyer.id, target.productId)) ? "OK" : "FAIL");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await client.end();
  });
