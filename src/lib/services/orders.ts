/**
 * Order read service (server-only). Buyer order detail with sub-orders, items,
 * and payout summary. Ownership is enforced by callers passing the buyer id.
 */
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { orderItems, orders, subOrders, vendors } from "@/lib/db/schema";

export interface OrderDetailItem {
  id: string;
  productId: string;
  productName: string;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
}

export interface OrderDetailSub {
  id: string;
  number: string;
  vendorName: string;
  vendorSlug: string;
  status: string;
  subtotalCents: number;
  commissionCents: number;
  payoutCents: number;
  items: OrderDetailItem[];
}

export interface OrderDetail {
  id: string;
  number: string;
  status: string;
  subtotalCents: number;
  totalCents: number;
  paymentMethod: string;
  createdAt: Date;
  shipping: {
    recipient: string;
    phone: string;
    line1: string;
    city: string;
    postalCode: string | null;
  };
  subOrders: OrderDetailSub[];
}

export async function getOrderForBuyer(orderId: string, buyerId: string): Promise<OrderDetail | null> {
  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.id, orderId), eq(orders.userId, buyerId)))
    .limit(1);
  if (!order) return null;

  const subs = await db
    .select({
      id: subOrders.id,
      number: subOrders.number,
      vendorName: vendors.name,
      vendorSlug: vendors.slug,
      status: subOrders.status,
      subtotalCents: subOrders.subtotalCents,
      commissionCents: subOrders.commissionCents,
      payoutCents: subOrders.payoutCents,
    })
    .from(subOrders)
    .innerJoin(vendors, eq(vendors.id, subOrders.vendorId))
    .where(eq(subOrders.orderId, orderId))
    .orderBy(asc(subOrders.number));

  const items = await db
    .select({
      id: orderItems.id,
      subOrderId: orderItems.subOrderId,
      productId: orderItems.productId,
      productName: orderItems.productNameSnapshot,
      unitPriceCents: orderItems.unitPriceCents,
      quantity: orderItems.quantity,
      lineTotalCents: orderItems.lineTotalCents,
    })
    .from(orderItems)
    .innerJoin(subOrders, eq(subOrders.id, orderItems.subOrderId))
    .where(eq(subOrders.orderId, orderId));

  const itemsBySub = new Map<string, OrderDetailItem[]>();
  for (const it of items) {
    const arr = itemsBySub.get(it.subOrderId) ?? [];
    arr.push({
      id: it.id,
      productId: it.productId,
      productName: it.productName,
      unitPriceCents: it.unitPriceCents,
      quantity: it.quantity,
      lineTotalCents: it.lineTotalCents,
    });
    itemsBySub.set(it.subOrderId, arr);
  }

  return {
    id: order.id,
    number: order.number,
    status: order.status,
    subtotalCents: order.subtotalCents,
    totalCents: order.totalCents,
    paymentMethod: order.paymentMethod,
    createdAt: order.createdAt,
    shipping: {
      recipient: order.shippingRecipient,
      phone: order.shippingPhone,
      line1: order.shippingLine1,
      city: order.shippingCity,
      postalCode: order.shippingPostalCode,
    },
    subOrders: subs.map((s) => ({ ...s, items: itemsBySub.get(s.id) ?? [] })),
  };
}
