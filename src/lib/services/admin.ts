/**
 * Admin read service (server-only). Platform-wide analytics + order monitoring.
 * All monetary aggregates exclude cancelled sub-orders.
 */
import { and, desc, eq, gte, ne, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { orders, subOrders, users, vendors } from "@/lib/db/schema";

export interface PlatformStats {
  vendors: { total: number; active: number; pending: number; suspended: number };
  orders: number;
  gmv: number; // cents (non-cancelled)
  commission: number;
  payout: number;
}

export async function platformStats(): Promise<PlatformStats> {
  const [v] = await db
    .select({
      total: sql<number>`count(*)::int`,
      active: sql<number>`count(*) filter (where ${vendors.status} = 'active')::int`,
      pending: sql<number>`count(*) filter (where ${vendors.status} = 'pending')::int`,
      suspended: sql<number>`count(*) filter (where ${vendors.status} = 'suspended')::int`,
    })
    .from(vendors);

  const [o] = await db.select({ n: sql<number>`count(*)::int` }).from(orders);

  const [money] = await db
    .select({
      gmv: sql<number>`coalesce(sum(${subOrders.subtotalCents}),0)::int`,
      commission: sql<number>`coalesce(sum(${subOrders.commissionCents}),0)::int`,
      payout: sql<number>`coalesce(sum(${subOrders.payoutCents}),0)::int`,
    })
    .from(subOrders)
    .where(ne(subOrders.status, "cancelled"));

  return {
    vendors: {
      total: v?.total ?? 0,
      active: v?.active ?? 0,
      pending: v?.pending ?? 0,
      suspended: v?.suspended ?? 0,
    },
    orders: o?.n ?? 0,
    gmv: money?.gmv ?? 0,
    commission: money?.commission ?? 0,
    payout: money?.payout ?? 0,
  };
}

/** Sub-order rows (all vendors) for the platform revenue chart. */
export async function platformRevenueRows(days: number) {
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
    .where(gte(subOrders.createdAt, since));
}

export interface TopVendor {
  id: string;
  name: string;
  orders: number;
  gmv: number;
  commission: number;
}

export async function topVendors(limit = 5): Promise<TopVendor[]> {
  return db
    .select({
      id: vendors.id,
      name: vendors.name,
      orders: sql<number>`count(${subOrders.id})::int`,
      gmv: sql<number>`coalesce(sum(${subOrders.subtotalCents}),0)::int`,
      commission: sql<number>`coalesce(sum(${subOrders.commissionCents}),0)::int`,
    })
    .from(vendors)
    .leftJoin(
      subOrders,
      and(eq(subOrders.vendorId, vendors.id), ne(subOrders.status, "cancelled")),
    )
    .groupBy(vendors.id, vendors.name)
    .orderBy(desc(sql`coalesce(sum(${subOrders.subtotalCents}),0)`))
    .limit(limit);
}

export interface AdminOrderRow {
  id: string;
  number: string;
  buyerName: string;
  buyerEmail: string;
  status: string;
  totalCents: number;
  createdAt: Date;
  subOrderCount: number;
}

export async function listAllOrders(): Promise<AdminOrderRow[]> {
  return db
    .select({
      id: orders.id,
      number: orders.number,
      buyerName: users.name,
      buyerEmail: users.email,
      status: orders.status,
      totalCents: orders.totalCents,
      createdAt: orders.createdAt,
      subOrderCount: sql<number>`(select count(*) from ${subOrders} where ${subOrders.orderId} = ${orders.id})::int`,
    })
    .from(orders)
    .innerJoin(users, eq(users.id, orders.userId))
    .orderBy(desc(orders.createdAt));
}
