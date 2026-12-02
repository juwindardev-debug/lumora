/**
 * Lumora — reset (drops all rows). Handy before a clean re-seed.
 *   pnpm db:reset
 */
import "dotenv/config";
import { sql } from "drizzle-orm";
import { db, client } from "../src/lib/db";

async function main() {
  console.log("Resetting Lumora (truncating all tables)…");
  await db.execute(sql`
    TRUNCATE TABLE
      users, vendors, categories, products, product_images, reviews,
      addresses, orders, sub_orders, order_items, payouts, wishlist_items,
      audit_logs
    RESTART IDENTITY CASCADE;
  `);
  console.log("Done.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await client.end();
  });
