/**
 * M4 verification: vendor order lifecycle + revenue/payout + ownership.
 * Run: tsx scripts/verify-m4.ts
 */
import "dotenv/config";
import { and, eq } from "drizzle-orm";
import { db, client } from "../src/lib/db";
import { payouts, products, subOrders, users, vendors } from "../src/lib/db/schema";
import { addToCart, clearCart } from "../src/lib/services/cart";
import { placeOrder } from "../src/lib/services/checkout";
import {
  listVendorSubOrders,
  updateVendorSubOrderStatus,
  StatusError,
  getVendorRevenueRows,
} from "../src/lib/services/vendor-orders";
import { aggregateDailyRevenue, canTransition } from "../src/lib/domain/vendor-orders";

const shipping = {
  recipient: "Andi Pembeli",
  phone: "081200000001",
  line1: "Jl. Cendana No. 12",
  city: "Jakarta Pusat",
  postalCode: "10310",
};

async function stockOf(id: string) {
  const [p] = await db.select({ stock: products.stock }).from(products).where(eq(products.id, id)).limit(1);
  return p?.stock ?? -1;
}
async function subStatus(id: string) {
  const [s] = await db.select({ status: subOrders.status }).from(subOrders).where(eq(subOrders.id, id)).limit(1);
  return s?.status;
}
async function payoutStatus(subId: string) {
  const [p] = await db.select({ status: payouts.status }).from(payouts).where(eq(payouts.subOrderId, subId)).limit(1);
  return p?.status;
}

async function main() {
  const [buyer] = await db.select().from(users).where(eq(users.email, "buyer@lumora.test")).limit(1);
  const [atelier] = await db.select().from(vendors).where(eq(vendors.slug, "atelier-senja")).limit(1);
  const [bima] = await db.select().from(vendors).where(eq(vendors.slug, "bima-keramik")).limit(1);
  const [kalung] = await db.select().from(products).where(eq(products.slug, "kalung-bulan-emas")).limit(1); // atelier
  const [mangkuk] = await db.select().from(products).where(eq(products.slug, "mangkuk-stoneware-oat")).limit(1); // bima

  // ---- Fresh paid order (atelier) ----
  await clearCart(buyer.id);
  await addToCart(buyer.id, kalung.id, 1);
  const order = await placeOrder(buyer.id, shipping, "qris");
  const atelierSubs = await listVendorSubOrders(atelier.id);
  const atelierSub = atelierSubs.find((s) => s.status === "paid" && s.orderNumber === order.orderNumber)!;

  console.log("=== M4: status lifecycle ===");
  console.log("new sub-order is 'paid':", (await subStatus(atelierSub.id)) === "paid" ? "OK" : "FAIL");
  console.log("paid->shipped allowed:", canTransition("paid", "shipped") ? "OK" : "FAIL");
  console.log("shipped->cancelled NOT allowed:", !canTransition("shipped", "cancelled") ? "OK" : "FAIL");

  await updateVendorSubOrderStatus(atelier.id, atelierSub.id, "shipped");
  console.log("after ship -> shipped:", (await subStatus(atelierSub.id)) === "shipped" ? "OK" : "FAIL");

  await updateVendorSubOrderStatus(atelier.id, atelierSub.id, "completed");
  console.log("after complete -> completed:", (await subStatus(atelierSub.id)) === "completed" ? "OK" : "FAIL");
  console.log("payout marked paid on completion:", (await payoutStatus(atelierSub.id)) === "paid" ? "OK" : "FAIL");

  // ---- Ownership: bima cannot touch atelier's sub-order ----
  let blocked = false;
  try {
    await updateVendorSubOrderStatus(bima.id, atelierSub.id, "cancelled");
  } catch (e) {
    blocked = e instanceof StatusError;
  }
  console.log("\n=== M4: ownership scoping ===");
  console.log("other vendor cannot update sub-order:", blocked ? "OK" : "FAIL");

  // ---- Cancel restock ----
  await clearCart(buyer.id);
  await addToCart(buyer.id, mangkuk.id, 2);
  const order2 = await placeOrder(buyer.id, shipping, "qris");
  const bimaSubs = await listVendorSubOrders(bima.id);
  const bimaSub = bimaSubs.find((s) => s.orderNumber === order2.orderNumber)!;
  const stockAfterOrder = await stockOf(mangkuk.id);
  await updateVendorSubOrderStatus(bima.id, bimaSub.id, "cancelled");
  const stockAfterCancel = await stockOf(mangkuk.id);
  console.log("\n=== M4: cancel restock ===");
  console.log(`stock restored on cancel: ${stockAfterOrder}->${stockAfterCancel} (+2)`, stockAfterCancel === stockAfterOrder + 2 ? "OK" : "FAIL");

  // ---- Revenue aggregation from real DB rows ----
  const rows = await getVendorRevenueRows(atelier.id, 30);
  const rev = aggregateDailyRevenue(rows, 30);
  console.log("\n=== M4: revenue aggregation ===");
  console.log("series length 30:", rev.series.length === 30 ? "OK" : "FAIL");
  console.log("non-cancelled orders counted > 0:", rev.totals.orders > 0 ? "OK" : "FAIL");
  console.log("payout total = gross - commission:", rev.totals.payout === rev.totals.gross - rev.totals.commission ? "OK" : "FAIL");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await client.end();
  });
