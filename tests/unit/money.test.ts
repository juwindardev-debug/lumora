import { describe, it, expect } from "vitest";
import {
  DEFAULT_COMMISSION_BPS,
  lineCommissionCents,
  priceLine,
  priceSubOrder,
  priceOrderByVendor,
  formatIDR,
} from "@/lib/domain/money";

describe("lineCommissionCents", () => {
  it("computes 10% of a line, rounded half-up", () => {
    expect(lineCommissionCents(100_000, 1000)).toBe(10_000);
    expect(lineCommissionCents(99_999, 1000)).toBe(10_000); // 9999.9 -> 10000
    expect(lineCommissionCents(99_994, 1000)).toBe(9_999); // 9999.4 -> 9999
  });

  it("handles 0% and 100%", () => {
    expect(lineCommissionCents(50_000, 0)).toBe(0);
    expect(lineCommissionCents(50_000, 10_000)).toBe(50_000);
  });

  it("rejects out-of-range rates and negative totals", () => {
    expect(() => lineCommissionCents(1000, -1)).toThrow();
    expect(() => lineCommissionCents(1000, 10_001)).toThrow();
    expect(() => lineCommissionCents(-1, 1000)).toThrow();
  });
});

describe("priceLine", () => {
  it("multiplies unit price by quantity and commissions the line total", () => {
    const r = priceLine({ unitPriceCents: 25_000, quantity: 3 }, DEFAULT_COMMISSION_BPS);
    expect(r.lineTotalCents).toBe(75_000);
    expect(r.commissionCents).toBe(7_500);
  });

  it("rejects non-positive / non-integer quantity", () => {
    expect(() => priceLine({ unitPriceCents: 1000, quantity: 0 }, 1000)).toThrow();
    expect(() => priceLine({ unitPriceCents: 1000, quantity: 1.5 }, 1000)).toThrow();
  });
});

describe("priceSubOrder", () => {
  it("sums lines and keeps payout = subtotal - commission (exact)", () => {
    const totals = priceSubOrder([
      { lineTotalCents: 100_000, commissionCents: 10_000 },
      { lineTotalCents: 50_000, commissionCents: 5_000 },
    ]);
    expect(totals.subtotalCents).toBe(150_000);
    expect(totals.commissionCents).toBe(15_000);
    expect(totals.payoutCents).toBe(135_000);
    expect(totals.payoutCents).toBe(totals.subtotalCents - totals.commissionCents);
  });

  it("empty sub-order is all zeros", () => {
    expect(priceSubOrder([])).toEqual({ subtotalCents: 0, commissionCents: 0, payoutCents: 0 });
  });
});

describe("priceOrderByVendor (AC-01: 2 products from 2 vendors -> 2 sub-orders)", () => {
  it("splits a cart into per-vendor sub-order totals", () => {
    const vendorA = priceLine({ unitPriceCents: 200_000, quantity: 1 }, 1000); // 200k, comm 20k
    const vendorB = priceLine({ unitPriceCents: 80_000, quantity: 2 }, 1000); // 160k, comm 16k
    const result = priceOrderByVendor({
      "vendor-a": [vendorA],
      "vendor-b": [vendorB],
    });

    expect(Object.keys(result)).toHaveLength(2);
    expect(result["vendor-a"]).toEqual({
      subtotalCents: 200_000,
      commissionCents: 20_000,
      payoutCents: 180_000,
    });
    expect(result["vendor-b"]).toEqual({
      subtotalCents: 160_000,
      commissionCents: 16_000,
      payoutCents: 144_000,
    });

    // Whole-order subtotal equals the sum of the sub-orders.
    const wholeSubtotal = Object.values(result).reduce((s, v) => s + v.subtotalCents, 0);
    expect(wholeSubtotal).toBe(360_000);
  });
});

describe("formatIDR", () => {
  it("formats integer cents as rupiah without decimals", () => {
    // Intl uses non-breaking spaces; normalise before comparing.
    const norm = (s: string) => s.replace(/\s/g, " ");
    expect(norm(formatIDR(1_234_500))).toContain("12.345");
    expect(norm(formatIDR(1_234_500))).toContain("Rp");
  });
});
