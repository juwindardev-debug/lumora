/**
 * Checkout service (server-only). The atomic heart of the marketplace.
 *
 * placeOrder() runs everything in ONE transaction:
 *   1. conditional stock decrement per line  (UPDATE ... WHERE stock >= qty)
 *      -> if any line can't be satisfied the whole tx rolls back (no oversell),
 *   2. insert order (buyer + shipping snapshot),
 *   3. per vendor: insert sub_order + order_items (commission snapshot) + payout
 *      (payout = subtotal - commission, enforced by a DB CHECK too),
 *   4. clear the buyer's cart.
 */
import { and, eq, gte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  cartItems,
  orderItems,
  orders,
  payouts,
  products,
  subOrders,
} from "@/lib/db/schema";
import { getCartLines } from "@/lib/services/cart";
import { planCheckout, findOversold, type CheckoutLine } from "@/lib/domain/checkout";

export interface ShippingInput {
  recipient: string;
  phone: string;
  line1: string;
  city: string;
  postalCode?: string | null;
}

export interface PlaceOrderResult {
  orderId: string;
  orderNumber: string;
  subOrderCount: number;
  subtotalCents: number;
}

export class CheckoutError extends Error {}

function rand(n: number): string {
  return Math.random().toString(36).slice(2, 2 + n).toUpperCase();
}

function genOrderNumber(): string {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `LMR-${ymd}-${rand(6)}`;
}

export async function placeOrder(
  userId: string,
  shipping: ShippingInput,
  paymentMethod: "qris" | "card",
): Promise<PlaceOrderResult> {
  const lines = await getCartLines(userId);
  if (lines.length === 0) throw new CheckoutError("Keranjang kosong.");

  // Pre-check availability (fast, friendly errors) — the tx enforces it atomically.
  const unavailable = lines.filter((l) => !l.isActive || l.vendorStatus !== "active");
  if (unavailable.length > 0) {
    throw new CheckoutError(`Beberapa produk tidak tersedia: ${unavailable.map((u) => u.name).join(", ")}`);
  }
  const oversold = findOversold(
    lines.map((l) => ({ productId: l.productId, productName: l.name, quantity: l.quantity, stock: l.stock })),
  );
  if (oversold.length > 0) {
    throw new CheckoutError(
      `Stok tidak cukup untuk: ${oversold.map((o) => `${o.productName} (tersisa ${o.stock})`).join(", ")}`,
    );
  }

  const checkoutLines: CheckoutLine[] = lines.map((l) => ({
    productId: l.productId,
    productName: l.name,
    vendorId: l.vendorId,
    vendorName: l.vendorName,
    unitPriceCents: l.priceCents,
    quantity: l.quantity,
    commissionBps: l.commissionBps,
  }));
  const plan = planCheckout(checkoutLines);

  const orderNumber = genOrderNumber();

  const result = await db.transaction(async (tx) => {
    // 1) Atomic conditional stock decrement (anti-oversell).
    for (const line of checkoutLines) {
      const updated = await tx
        .update(products)
        .set({ stock: sql`${products.stock} - ${line.quantity}`, updatedAt: new Date() })
        .where(and(eq(products.id, line.productId), gte(products.stock, line.quantity)))
        .returning({ id: products.id });
      if (updated.length === 0) {
        throw new CheckoutError(`Stok tidak cukup untuk ${line.productName}.`);
      }
    }

    // 2) Order.
    const [order] = await tx
      .insert(orders)
      .values({
        userId,
        number: orderNumber,
        status: "paid",
        subtotalCents: plan.subtotalCents,
        totalCents: plan.totalCents,
        shippingRecipient: shipping.recipient,
        shippingPhone: shipping.phone,
        shippingLine1: shipping.line1,
        shippingCity: shipping.city,
        shippingPostalCode: shipping.postalCode ?? null,
        paymentMethod,
      })
      .returning({ id: orders.id });

    // 3) Sub-orders per vendor + items + payout.
    let seq = 0;
    for (const so of plan.subOrders) {
      seq += 1;
      const [sub] = await tx
        .insert(subOrders)
        .values({
          orderId: order.id,
          vendorId: so.vendorId,
          number: `${orderNumber}-${String(seq).padStart(2, "0")}`,
          status: "paid",
          subtotalCents: so.subtotalCents,
          commissionCents: so.commissionCents,
          payoutCents: so.payoutCents,
        })
        .returning({ id: subOrders.id });

      await tx.insert(orderItems).values(
        so.items.map((it) => ({
          subOrderId: sub.id,
          productId: it.productId,
          productNameSnapshot: it.productName,
          unitPriceCents: it.unitPriceCents,
          quantity: it.quantity,
          lineTotalCents: it.lineTotalCents,
          commissionBps: it.commissionBps,
          commissionCents: it.commissionCents,
        })),
      );

      await tx.insert(payouts).values({
        vendorId: so.vendorId,
        subOrderId: sub.id,
        amountCents: so.payoutCents,
        commissionCents: so.commissionCents,
        status: "pending",
      });
    }

    // 4) Clear cart.
    await tx.delete(cartItems).where(eq(cartItems.userId, userId));

    return { orderId: order.id, subOrderCount: plan.subOrders.length };
  });

  return {
    orderId: result.orderId,
    orderNumber,
    subOrderCount: result.subOrderCount,
    subtotalCents: plan.subtotalCents,
  };
}
