/**
 * Vendor order service (server-only). All operations are scoped to the vendor,
 * so a vendor can only view/manage its own sub-orders (ownership in the WHERE).
 */
import { and, asc, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { orderItems, orders, payouts, products, subOrders, users } from "@/lib/db/schema";
import { canTransition, shouldRestock, type SubOrderStatus } from "@/lib/domain/vendor-orders";

export interface VendorSubOrderRow {
  id: string;
  number: string;
  status: string;
  subtotalCents: number;
  commissionCents: number;
  payoutCents: number;
  createdAt: Date;
  buyerName: string;
  orderNumber: string;
  itemCount: number;
}

export async function listVendorSubOrders(vendorId: string): Promise<VendorSubOrderRow[]> {
  const rows = await db
    .select({
      id: subOrders.id,
      number: subOrders.number,
      status: subOrders.status,
      subtotalCents: subOrders.subtotalCents,
      commissionCents: subOrders.commissionCents,
      payoutCents: subOrders.payoutCents,
      createdAt: subOrders.createdAt,
      buyerName: users.name,
      orderNumber: orders.number,
      itemCount: sql<number>`(select count(*) from ${orderItems} where ${orderItems.subOrderId} = ${subOrders.id})::int`,
    })
    .from(subOrders)
    .innerJoin(orders, eq(orders.id, subOrders.orderId))
    .innerJoin(users, eq(users.id, orders.userId))
    .where(eq(subOrders.vendorId, vendorId))
    .orderBy(desc(subOrders.createdAt));
  return rows;
}

export interface VendorSubOrderDetail {
  id: string;
  number: string;
  status: string;
  subtotalCents: number;
  commissionCents: number;
  payoutCents: number;
  createdAt: Date;
  orderNumber: string;
  buyerName: string;
  shipping: { recipient: string; phone: string; line1: string; city: string; postalCode: string | null };
  items: { id: string; productId: string; productName: string; unitPriceCents: number; quantity: number; lineTotalCents: number; commissionCents: number }[];
}

export async function getVendorSubOrder(vendorId: string, subOrderId: string): Promise<VendorSubOrderDetail | null> {
  const [sub] = await db
    .select({
      id: subOrders.id,
      number: subOrders.number,
      status: subOrders.status,
      subtotalCents: subOrders.subtotalCents,
      commissionCents: subOrders.commissionCents,
      payoutCents: subOrders.payoutCents,
      createdAt: subOrders.createdAt,
      orderNumber: orders.number,
      buyerName: users.name,
      recipient: orders.shippingRecipient,
      phone: orders.shippingPhone,
      line1: orders.shippingLine1,
      city: orders.shippingCity,
      postalCode: orders.shippingPostalCode,
    })
    .from(subOrders)
    .innerJoin(orders, eq(orders.id, subOrders.orderId))
    .innerJoin(users, eq(users.id, orders.userId))
    .where(and(eq(subOrders.id, subOrderId), eq(subOrders.vendorId, vendorId)))
    .limit(1);
  if (!sub) return null;

  const items = await db
    .select({
      id: orderItems.id,
      productId: orderItems.productId,
      productName: orderItems.productNameSnapshot,
      unitPriceCents: orderItems.unitPriceCents,
      quantity: orderItems.quantity,
      lineTotalCents: orderItems.lineTotalCents,
      commissionCents: orderItems.commissionCents,
    })
    .from(orderItems)
    .where(eq(orderItems.subOrderId, subOrderId))
    .orderBy(asc(orderItems.productNameSnapshot));

  return {
    id: sub.id,
    number: sub.number,
    status: sub.status,
    subtotalCents: sub.subtotalCents,
    commissionCents: sub.commissionCents,
    payoutCents: sub.payoutCents,
    createdAt: sub.createdAt,
    orderNumber: sub.orderNumber,
    buyerName: sub.buyerName,
    shipping: {
      recipient: sub.recipient,
      phone: sub.phone,
      line1: sub.line1,
      city: sub.city,
      postalCode: sub.postalCode,
    },
    items,
  };
}

export class StatusError extends Error {}

/**
 * Transition a sub-order's status (scoped to the vendor). On cancel (pre-ship)
 * the item stock is restored; on completion the vendor payout is marked paid.
 */
export async function updateVendorSubOrderStatus(
  vendorId: string,
  subOrderId: string,
  to: SubOrderStatus,
): Promise<void> {
  const [sub] = await db
    .select({ id: subOrders.id, status: subOrders.status })
    .from(subOrders)
    .where(and(eq(subOrders.id, subOrderId), eq(subOrders.vendorId, vendorId)))
    .limit(1);
  if (!sub) throw new StatusError("Pesanan tidak ditemukan.");
  const from = sub.status as SubOrderStatus;
  if (!canTransition(from, to)) {
    throw new StatusError(`Tidak dapat mengubah status dari ${from} ke ${to}.`);
  }

  await db.transaction(async (tx) => {
    await tx.update(subOrders).set({ status: to }).where(eq(subOrders.id, subOrderId));

    if (shouldRestock(from, to)) {
      const items = await tx
        .select({ productId: orderItems.productId, quantity: orderItems.quantity })
        .from(orderItems)
        .where(eq(orderItems.subOrderId, subOrderId));
      for (const it of items) {
        await tx
          .update(products)
          .set({ stock: sql`${products.stock} + ${it.quantity}`, updatedAt: new Date() })
          .where(eq(products.id, it.productId));
      }
    }

    if (to === "completed") {
      await tx.update(payouts).set({ status: "paid" }).where(eq(payouts.subOrderId, subOrderId));
    }
  });
}

/** Sub-orders created in the last `days` days (for the revenue chart/summary). */
export async function getVendorRevenueRows(vendorId: string, days: number) {
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  since.setUTCDate(since.getUTCDate() - (days - 1));
  return db
    .select({
      createdAt: subOrders.createdAt,
      subtotalCents: subOrders.subtotalCents,
      commissionCents: subOrders.commissionCents,
      payoutCents: subOrders.payoutCents,
      status: subOrders.status,
    })
    .from(subOrders)
    .where(and(eq(subOrders.vendorId, vendorId), gte(subOrders.createdAt, since)));
}

export interface PayoutRow {
  id: string;
  subOrderNumber: string;
  amountCents: number;
  commissionCents: number;
  status: string;
  createdAt: Date;
}

export async function listVendorPayouts(vendorId: string): Promise<PayoutRow[]> {
  return db
    .select({
      id: payouts.id,
      subOrderNumber: subOrders.number,
      amountCents: payouts.amountCents,
      commissionCents: payouts.commissionCents,
      status: payouts.status,
      createdAt: payouts.createdAt,
    })
    .from(payouts)
    .innerJoin(subOrders, eq(subOrders.id, payouts.subOrderId))
    .where(eq(payouts.vendorId, vendorId))
    .orderBy(desc(payouts.createdAt));
}
