/**
 * Lumora — money & commission math (pure, deterministic, unit-tested).
 *
 * All amounts are integer cents (IDR). Commission is expressed in basis points
 * (bps): 1000 bps = 10%. Per-item commission is rounded half-up to the nearest
 * cent; a sub-order's commission is the sum of its item commissions, so that
 * `payout = subtotal - commission` holds exactly (enforced by a DB CHECK).
 */

export const DEFAULT_COMMISSION_BPS = 1000; // 10%

/** Commission for a single line, rounded half-up to the nearest cent. */
export function lineCommissionCents(lineTotalCents: number, commissionBps: number): number {
  if (lineTotalCents < 0) throw new Error("lineTotalCents must be >= 0");
  if (commissionBps < 0 || commissionBps > 10_000) {
    throw new Error("commissionBps must be between 0 and 10000");
  }
  return Math.round((lineTotalCents * commissionBps) / 10_000);
}

export interface PricedLine {
  unitPriceCents: number;
  quantity: number;
}

export interface LineTotals {
  lineTotalCents: number;
  commissionCents: number;
}

/** Compute a single line's total and its commission at the given rate. */
export function priceLine(line: PricedLine, commissionBps: number): LineTotals {
  if (!Number.isInteger(line.quantity) || line.quantity <= 0) {
    throw new Error("quantity must be a positive integer");
  }
  if (line.unitPriceCents < 0) throw new Error("unitPriceCents must be >= 0");
  const lineTotalCents = line.unitPriceCents * line.quantity;
  return {
    lineTotalCents,
    commissionCents: lineCommissionCents(lineTotalCents, commissionBps),
  };
}

export interface SubOrderTotals {
  subtotalCents: number;
  commissionCents: number;
  payoutCents: number;
}

/**
 * Aggregate lines for one vendor into a sub-order total.
 * `payoutCents` is always `subtotalCents - commissionCents` (exact).
 */
export function priceSubOrder(lines: LineTotals[]): SubOrderTotals {
  let subtotalCents = 0;
  let commissionCents = 0;
  for (const l of lines) {
    subtotalCents += l.lineTotalCents;
    commissionCents += l.commissionCents;
  }
  return {
    subtotalCents,
    commissionCents,
    payoutCents: subtotalCents - commissionCents,
  };
}

/**
 * Split a cart (lines grouped by vendor) into per-vendor sub-order totals.
 * The sum of sub-order subtotals equals the whole order subtotal.
 */
export function priceOrderByVendor(
  linesByVendor: Record<string, LineTotals[]>,
): Record<string, SubOrderTotals> {
  const out: Record<string, SubOrderTotals> = {};
  for (const [vendorId, lines] of Object.entries(linesByVendor)) {
    out[vendorId] = priceSubOrder(lines);
  }
  return out;
}

/** Format integer cents as Indonesian rupiah, e.g. 1234500 -> "Rp 12.345". */
export function formatIDR(cents: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Math.round(cents) / 100);
}
