/**
 * Lumora — vendor order & revenue helpers (pure, testable, no DB).
 *
 * Sub-order status lifecycle (FR-15):
 *   paid ──▶ shipped ──▶ completed
 *     └────▶ cancelled
 * Cancelling is only allowed before shipping (restock happens on cancel).
 */

export const SUB_ORDER_STATUSES = ["paid", "shipped", "completed", "cancelled"] as const;
export type SubOrderStatus = (typeof SUB_ORDER_STATUSES)[number];

export const SUB_ORDER_STATUS_LABELS: Record<SubOrderStatus, string> = {
  paid: "Dibayar",
  shipped: "Dikirim",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

const TRANSITIONS: Record<SubOrderStatus, SubOrderStatus[]> = {
  paid: ["shipped", "cancelled"],
  shipped: ["completed"],
  completed: [],
  cancelled: [],
};

export function nextStatuses(from: SubOrderStatus): SubOrderStatus[] {
  return TRANSITIONS[from] ?? [];
}

export function canTransition(from: SubOrderStatus, to: SubOrderStatus): boolean {
  return nextStatuses(from).includes(to);
}

export function isSubOrderStatus(value: string): value is SubOrderStatus {
  return (SUB_ORDER_STATUSES as readonly string[]).includes(value);
}

/** Cancelling restocks the items (only allowed pre-shipment). */
export function shouldRestock(from: SubOrderStatus, to: SubOrderStatus): boolean {
  return to === "cancelled" && from === "paid";
}

export interface RevenueRow {
  createdAt: Date;
  subtotalCents: number;
  commissionCents: number;
  payoutCents: number;
  status: string;
}

export interface RevenuePoint {
  date: string; // YYYY-MM-DD
  gross: number; // cents
  commission: number;
  payout: number;
}

export interface RevenueSummary {
  series: RevenuePoint[];
  totals: { gross: number; commission: number; payout: number; orders: number };
}

function dayKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/**
 * Aggregate non-cancelled sub-orders into a daily series over the last `days`
 * days (inclusive of today), plus overall totals. Days with no sales appear as
 * zero so charts render a continuous timeline.
 */
export function aggregateDailyRevenue(rows: RevenueRow[], days = 30, now = new Date()): RevenueSummary {
  const buckets = new Map<string, RevenuePoint>();
  const start = new Date(now);
  start.setUTCHours(0, 0, 0, 0);
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(start);
    d.setUTCDate(d.getUTCDate() - i);
    const key = dayKey(d);
    buckets.set(key, { date: key, gross: 0, commission: 0, payout: 0 });
  }

  const totals = { gross: 0, commission: 0, payout: 0, orders: 0 };
  for (const r of rows) {
    if (r.status === "cancelled") continue;
    const key = dayKey(new Date(r.createdAt));
    const b = buckets.get(key);
    // Only rows inside the window count, so totals always equal the series sum.
    if (!b) continue;
    totals.gross += r.subtotalCents;
    totals.commission += r.commissionCents;
    totals.payout += r.payoutCents;
    totals.orders += 1;
    b.gross += r.subtotalCents;
    b.commission += r.commissionCents;
    b.payout += r.payoutCents;
  }

  return { series: [...buckets.values()], totals };
}
