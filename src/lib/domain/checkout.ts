/**
 * Lumora — checkout planning (pure, testable, no DB).
 *
 * Takes the priced cart lines (each already joined to its product & vendor) and
 * splits them into one planned sub-order per vendor, computing per-item
 * commission and per-sub-order subtotal/commission/payout. This is the exact
 * math the atomic checkout will persist — kept pure so it is unit-tested.
 */
import { lineCommissionCents } from "./money";

export interface CheckoutLine {
  productId: string;
  productName: string;
  vendorId: string;
  vendorName: string;
  unitPriceCents: number;
  quantity: number;
  commissionBps: number;
}

export interface PlannedItem {
  productId: string;
  productName: string;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
  commissionBps: number;
  commissionCents: number;
}

export interface PlannedSubOrder {
  vendorId: string;
  vendorName: string;
  items: PlannedItem[];
  subtotalCents: number;
  commissionCents: number;
  payoutCents: number;
}

export interface CheckoutPlan {
  subOrders: PlannedSubOrder[];
  subtotalCents: number;
  totalCents: number;
}

/**
 * Build the checkout plan: one sub-order per vendor, with per-item commission
 * and payout = subtotal - commission (exact). Throws on invalid quantities.
 */
export function planCheckout(lines: CheckoutLine[]): CheckoutPlan {
  const byVendor = new Map<string, PlannedSubOrder>();

  for (const line of lines) {
    if (!Number.isInteger(line.quantity) || line.quantity <= 0) {
      throw new Error(`Invalid quantity for ${line.productId}`);
    }
    const lineTotalCents = line.unitPriceCents * line.quantity;
    const commissionCents = lineCommissionCents(lineTotalCents, line.commissionBps);
    const item: PlannedItem = {
      productId: line.productId,
      productName: line.productName,
      unitPriceCents: line.unitPriceCents,
      quantity: line.quantity,
      lineTotalCents,
      commissionBps: line.commissionBps,
      commissionCents,
    };

    let group = byVendor.get(line.vendorId);
    if (!group) {
      group = {
        vendorId: line.vendorId,
        vendorName: line.vendorName,
        items: [],
        subtotalCents: 0,
        commissionCents: 0,
        payoutCents: 0,
      };
      byVendor.set(line.vendorId, group);
    }
    group.items.push(item);
    group.subtotalCents += lineTotalCents;
    group.commissionCents += commissionCents;
    group.payoutCents = group.subtotalCents - group.commissionCents;
  }

  const subOrders = [...byVendor.values()];
  const subtotalCents = subOrders.reduce((s, so) => s + so.subtotalCents, 0);
  return { subOrders, subtotalCents, totalCents: subtotalCents };
}

/**
 * Find cart lines that exceed available stock (oversell guard, pre-check).
 * The DB transaction still enforces this atomically; this is for early UX.
 */
export function findOversold(
  lines: { productId: string; productName: string; quantity: number; stock: number }[],
): { productId: string; productName: string; quantity: number; stock: number }[] {
  return lines.filter((l) => l.quantity > l.stock);
}
