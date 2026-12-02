import { describe, it, expect } from "vitest";
import {
  canTransition,
  nextStatuses,
  shouldRestock,
  isSubOrderStatus,
  aggregateDailyRevenue,
  type RevenueRow,
} from "@/lib/domain/vendor-orders";

describe("sub-order status transitions", () => {
  it("paid can go to shipped or cancelled", () => {
    expect(nextStatuses("paid").sort()).toEqual(["cancelled", "shipped"]);
    expect(canTransition("paid", "shipped")).toBe(true);
    expect(canTransition("paid", "cancelled")).toBe(true);
  });
  it("shipped can only complete (not cancel)", () => {
    expect(nextStatuses("shipped")).toEqual(["completed"]);
    expect(canTransition("shipped", "cancelled")).toBe(false);
  });
  it("completed and cancelled are terminal", () => {
    expect(nextStatuses("completed")).toEqual([]);
    expect(nextStatuses("cancelled")).toEqual([]);
    expect(canTransition("completed", "paid")).toBe(false);
  });
  it("restock only when cancelling from paid", () => {
    expect(shouldRestock("paid", "cancelled")).toBe(true);
    expect(shouldRestock("shipped", "cancelled")).toBe(false);
    expect(shouldRestock("paid", "shipped")).toBe(false);
  });
  it("isSubOrderStatus narrows valid values", () => {
    expect(isSubOrderStatus("paid")).toBe(true);
    expect(isSubOrderStatus("weird")).toBe(false);
  });
});

describe("aggregateDailyRevenue", () => {
  const now = new Date("2026-03-10T12:00:00Z");
  const row = (o: Partial<RevenueRow>): RevenueRow => ({
    createdAt: new Date("2026-03-10T08:00:00Z"),
    subtotalCents: 100_000,
    commissionCents: 10_000,
    payoutCents: 90_000,
    status: "completed",
    ...o,
  });

  it("produces a continuous series of `days` points ending today", () => {
    const { series } = aggregateDailyRevenue([], 7, now);
    expect(series).toHaveLength(7);
    expect(series[series.length - 1].date).toBe("2026-03-10");
    expect(series[0].date).toBe("2026-03-04");
  });

  it("sums non-cancelled rows into the right day and totals", () => {
    const { series, totals } = aggregateDailyRevenue(
      [
        row({ subtotalCents: 100_000, commissionCents: 10_000, payoutCents: 90_000 }),
        row({ subtotalCents: 50_000, commissionCents: 6_000, payoutCents: 44_000 }),
        row({ status: "cancelled", subtotalCents: 999_999, commissionCents: 0, payoutCents: 0 }),
      ],
      7,
      now,
    );
    const today = series.find((p) => p.date === "2026-03-10")!;
    expect(today.gross).toBe(150_000);
    expect(today.commission).toBe(16_000);
    expect(today.payout).toBe(134_000);
    expect(totals).toEqual({ gross: 150_000, commission: 16_000, payout: 134_000, orders: 2 });
  });

  it("ignores rows outside the window", () => {
    const { totals } = aggregateDailyRevenue([row({ createdAt: new Date("2025-01-01T00:00:00Z") })], 7, now);
    expect(totals.orders).toBe(0);
  });
});
