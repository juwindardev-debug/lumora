/**
 * M3 verification: atomic multi-vendor checkout (AC-01, AC-02, NFR-04).
 * Run: tsx scripts/verify-m3.ts
 */
import "dotenv/config";
import { and, eq, sql } from "drizzle-orm";
import { db, client } from "../src/lib/db";
import {
  cartItems,
  orders,
  orderItems,
  payouts,
  products,
  subOrders,
  users,
} from "../src/lib/db/schema";
import { addToCart, getCart, clearCart } from "../src/lib/services/cart";
import { placeOrder, CheckoutError } from "../src/lib/services/checkout";

const shipping = {
  recipient: "Andi Pembeli",
  phone: "081200000001",
  line1: "Jl. Cendana No. 12",
  city: "Jakarta Pusat",
  postalCode: "10310",
};

async function stockOf(productId: string) {
  const [p] = await db.select({ stock: products.stock }).from(products).where(eq(products.id, productId)).limit(1);
  return p?.stock ?? -1;
}
async function orderCount() {
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(orders);
  return r?.n ?? 0;
}

async function main() {
  const [buyer] = await db.select().from(users).where(eq(users.email, "buyer@lumora.test")).limit(1);
  if (!buyer) throw new Error("buyer missing");

  const [kalung] = await db.select().from(products).where(eq(products.slug, "kalung-bulan-emas")).limit(1); // Atelier (10%)
  const [mangkuk] = await db.select().from(products).where(eq(products.slug, "mangkuk-stoneware-oat")).limit(1); // Bima (12%)

  await clearCart(buyer.id);

  // ---------- SCENARIO A: happy multi-vendor checkout (AC-01) ----------
  const k0 = await stockOf(kalung.id);
  const m0 = await stockOf(mangkuk.id);
  await addToCart(buyer.id, kalung.id, 1);
  await addToCart(buyer.id, mangkuk.id, 2);
  const beforeOrders = await orderCount();

  const res = await placeOrder(buyer.id, shipping, "qris");
  const afterOrders = await orderCount();

  const subs = await db.select().from(subOrders).where(eq(subOrders.orderId, res.orderId));
  const items = await db
    .select()
    .from(orderItems)
    .innerJoin(subOrders, eq(subOrders.id, orderItems.subOrderId))
    .where(eq(subOrders.orderId, res.orderId));
  const payRows = await db
    .select()
    .from(payouts)
    .innerJoin(subOrders, eq(subOrders.id, payouts.subOrderId))
    .where(eq(subOrders.orderId, res.orderId));

  const k1 = await stockOf(kalung.id);
  const m1 = await stockOf(mangkuk.id);
  const cartLeft = await getCart(buyer.id);

  console.log("=== SCENARIO A: multi-vendor checkout (AC-01) ===");
  console.log(`order ${res.orderNumber}: sub-orders=${subs.length} (expect 2)`, subs.length === 2 ? "OK" : "FAIL");
  console.log(`orders count +1:`, afterOrders === beforeOrders + 1 ? "OK" : "FAIL");
  const kSub = subs.find((s) => s.vendorId === kalung.vendorId)!;
  const mSub = subs.find((s) => s.vendorId === mangkuk.vendorId)!;
  console.log(
    `Atelier sub: subtotal=${kSub.subtotalCents} comm=${kSub.commissionCents} payout=${kSub.payoutCents} (expect 485000/48500/436500)`,
    kSub.subtotalCents === 485000 && kSub.commissionCents === 48500 && kSub.payoutCents === 436500 ? "OK" : "FAIL",
  );
  console.log(
    `Bima sub:    subtotal=${mSub.subtotalCents} comm=${mSub.commissionCents} payout=${mSub.payoutCents} (expect 330000/39600/290400)`,
    mSub.subtotalCents === 330000 && mSub.commissionCents === 39600 && mSub.payoutCents === 290400 ? "OK" : "FAIL",
  );
  console.log(
    "payout = subtotal - commission for all sub-orders:",
    subs.every((s) => s.payoutCents === s.subtotalCents - s.commissionCents) ? "OK" : "FAIL",
  );
  console.log(`order total = sum subtotals:`, res.subtotalCents === 485000 + 330000 ? "OK" : "FAIL");
  console.log(`payout rows created = ${payRows.length} (expect 2):`, payRows.length === 2 ? "OK" : "FAIL");
  console.log(`order_items rows = ${items.length} (expect 2):`, items.length === 2 ? "OK" : "FAIL");
  console.log(`stock decremented exactly: kalung ${k0}->${k1} (-1)`, k1 === k0 - 1 ? "OK" : "FAIL");
  console.log(`                           mangkuk ${m0}->${m1} (-2)`, m1 === m0 - 2 ? "OK" : "FAIL");
  console.log(`cart cleared:`, cartLeft.lines.length === 0 ? "OK" : "FAIL");

  // ---------- SCENARIO B: oversell rejected, no partial writes (AC-02) ----------
  await clearCart(buyer.id);
  await addToCart(buyer.id, mangkuk.id, 2); // cart qty 2
  // Force stock below cart qty (still >= 0, passes CHECK).
  await db.update(products).set({ stock: 1 }).where(eq(products.id, mangkuk.id));
  const stockBefore = await stockOf(mangkuk.id);
  const ordersBefore = await orderCount();

  let threw = false;
  try {
    await placeOrder(buyer.id, shipping, "qris");
  } catch (e) {
    threw = e instanceof CheckoutError;
  }
  const stockAfter = await stockOf(mangkuk.id);
  const ordersAfter = await orderCount();
  const cartAfter = await getCart(buyer.id);

  console.log("\n=== SCENARIO B: oversell rejected + no partial writes (AC-02) ===");
  console.log("oversell throws CheckoutError:", threw ? "OK" : "FAIL");
  console.log("stock unchanged (no decrement):", stockAfter === stockBefore ? "OK" : "FAIL");
  console.log("no order created:", ordersAfter === ordersBefore ? "OK" : "FAIL");
  console.log("cart preserved (not cleared):", cartAfter.lines.length === 1 ? "OK" : "FAIL");

  // restore stock for seed integrity
  await db.update(products).set({ stock: m0 }).where(eq(products.id, mangkuk.id));
  await clearCart(buyer.id);

  // ---------- SCENARIO C: transaction rollback of the conditional-decrement guard ----------
  // Mirrors placeOrder's decrement block: if any line can't be satisfied, the
  // whole tx rolls back (earlier decrements are undone).
  const aBefore = await stockOf(kalung.id);
  const bBefore = await stockOf(mangkuk.id);
  let rolledBack = false;
  try {
    await db.transaction(async (tx) => {
      const u1 = await tx
        .update(products)
        .set({ stock: sql`${products.stock} - 1` })
        .where(and(eq(products.id, kalung.id), sql`${products.stock} >= 1`))
        .returning({ id: products.id });
      if (u1.length === 0) throw new Error("no stock A");
      // B: ask for more than available -> conditional update matches 0 rows -> throw
      const u2 = await tx
        .update(products)
        .set({ stock: sql`${products.stock} - 999999` })
        .where(and(eq(products.id, mangkuk.id), sql`${products.stock} >= 999999`))
        .returning({ id: products.id });
      if (u2.length === 0) throw new Error("no stock B");
    });
  } catch {
    rolledBack = true;
  }
  const aAfter = await stockOf(kalung.id);
  const bAfter = await stockOf(mangkuk.id);
  console.log("\n=== SCENARIO C: transaction rollback guard (NFR-04) ===");
  console.log("tx threw on insufficient stock:", rolledBack ? "OK" : "FAIL");
  console.log(`A stock restored after rollback ${aBefore}->${aAfter}:`, aAfter === aBefore ? "OK" : "FAIL");
  console.log(`B stock unchanged ${bBefore}->${bAfter}:`, bAfter === bBefore ? "OK" : "FAIL");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await client.end();
  });
