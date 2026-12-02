import { describe, it, expect } from "vitest";
import { planCheckout, findOversold, type CheckoutLine } from "@/lib/domain/checkout";

const line = (o: Partial<CheckoutLine>): CheckoutLine => ({
  productId: "p",
  productName: "Produk",
  vendorId: "v1",
  vendorName: "Vendor 1",
  unitPriceCents: 100_000,
  quantity: 1,
  commissionBps: 1000,
  ...o,
});

describe("planCheckout (AC-01: 2 products from 2 vendors -> 2 sub-orders)", () => {
  it("splits a cross-vendor cart into one sub-order per vendor with correct commission/payout", () => {
    const plan = planCheckout([
      line({ productId: "a", vendorId: "va", vendorName: "Atelier", unitPriceCents: 200_000, quantity: 1, commissionBps: 1000 }),
      line({ productId: "b", vendorId: "vb", vendorName: "Keramik", unitPriceCents: 80_000, quantity: 2, commissionBps: 1200 }),
    ]);

    expect(plan.subOrders).toHaveLength(2);
    expect(plan.subtotalCents).toBe(360_000);

    const va = plan.subOrders.find((s) => s.vendorId === "va")!;
    expect(va.subtotalCents).toBe(200_000);
    expect(va.commissionCents).toBe(20_000); // 10%
    expect(va.payoutCents).toBe(180_000);

    const vb = plan.subOrders.find((s) => s.vendorId === "vb")!;
    expect(vb.subtotalCents).toBe(160_000);
    expect(vb.commissionCents).toBe(19_200); // 12%
    expect(vb.payoutCents).toBe(140_800);

    // payout always equals subtotal - commission
    for (const so of plan.subOrders) {
      expect(so.payoutCents).toBe(so.subtotalCents - so.commissionCents);
    }
    // whole order subtotal equals sum of sub-orders
    expect(plan.subOrders.reduce((s, so) => s + so.subtotalCents, 0)).toBe(plan.subtotalCents);
  });

  it("groups multiple items of the same vendor into one sub-order", () => {
    const plan = planCheckout([
      line({ productId: "a", vendorId: "v1", quantity: 2, unitPriceCents: 50_000 }),
      line({ productId: "b", vendorId: "v1", quantity: 1, unitPriceCents: 30_000 }),
    ]);
    expect(plan.subOrders).toHaveLength(1);
    expect(plan.subOrders[0].items).toHaveLength(2);
    expect(plan.subOrders[0].subtotalCents).toBe(130_000);
  });

  it("computes per-item commission and sums it into the sub-order", () => {
    const plan = planCheckout([line({ unitPriceCents: 99_999, quantity: 1, commissionBps: 1000 })]);
    const item = plan.subOrders[0].items[0];
    expect(item.lineTotalCents).toBe(99_999);
    expect(item.commissionCents).toBe(10_000); // 9999.9 -> 10000
    expect(plan.subOrders[0].commissionCents).toBe(10_000);
  });

  it("throws on a non-positive quantity", () => {
    expect(() => planCheckout([line({ quantity: 0 })])).toThrow();
    expect(() => planCheckout([line({ quantity: -1 })])).toThrow();
  });
});

describe("findOversold", () => {
  it("flags lines whose quantity exceeds stock", () => {
    const over = findOversold([
      { productId: "a", productName: "A", quantity: 5, stock: 3 },
      { productId: "b", productName: "B", quantity: 2, stock: 2 },
    ]);
    expect(over.map((o) => o.productId)).toEqual(["a"]);
  });
  it("returns empty when all within stock", () => {
    expect(findOversold([{ productId: "a", productName: "A", quantity: 1, stock: 9 }])).toEqual([]);
  });
});
