import Link from "next/link";
import { eq, sql } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { requireActiveVendor } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { payouts, products } from "@/lib/db/schema";
import { getVendorRevenueRows } from "@/lib/services/vendor-orders";
import { aggregateDailyRevenue } from "@/lib/domain/vendor-orders";
import { formatIDR } from "@/lib/domain/money";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RevenueChartLazy as RevenueChart } from "@/components/vendor/revenue-chart-lazy";

export const metadata = { title: "Vendor Dashboard" };

export default async function VendorDashboardPage() {
  const t = await getTranslations("vendorApp");
  const { vendor } = await requireActiveVendor();

  const [productCount] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(products)
    .where(eq(products.vendorId, vendor.id));

  const [pendingPayout] = await db
    .select({ amount: sql<number>`coalesce(sum(${payouts.amountCents}),0)::int` })
    .from(payouts)
    .where(sql`${payouts.vendorId} = ${vendor.id} AND ${payouts.status} = 'pending'`);

  const revenueRows = await getVendorRevenueRows(vendor.id, 30);
  const revenue = aggregateDailyRevenue(revenueRows, 30);

  const stats = [
    { label: t("statProducts"), value: String(productCount?.n ?? 0) },
    { label: t("statSubOrders"), value: String(revenue.totals.orders) },
    { label: t("statSales"), value: formatIDR(revenue.totals.gross) },
    { label: t("statCommission"), value: formatIDR(revenue.totals.commission) },
    { label: t("statNet"), value: formatIDR(revenue.totals.payout) },
    { label: t("statPendingPayout"), value: formatIDR(pendingPayout?.amount ?? 0) },
  ];

  return (
    <div>
      <PageHeader
        title={vendor.name}
        description={t("dashboardSub")}
        actions={<Badge tone={vendor.status === "active" ? "success" : "warning"}>{vendor.status}</Badge>}
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((s) => (
          <Card key={s.label}>
            <div className="text-xs uppercase tracking-wide text-muted">{s.label}</div>
            <div className="mt-1 font-display text-2xl font-semibold text-fg tabular-nums">{s.value}</div>
          </Card>
        ))}
      </div>

      <Card className="mt-4">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-fg">{t("revenue30")}</h2>
          <div className="flex items-center gap-4 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: "oklch(0.62 0.18 300)" }} /> {t("legendSales")}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-gold" /> {t("legendNet")}
            </span>
          </div>
        </div>
        <RevenueChart data={revenue.series.map((p) => ({ date: p.date, gross: p.gross, payout: p.payout }))} />
      </Card>

      <div className="mt-4 flex flex-wrap gap-2">
        <Link href="/vendor/orders" className="rounded-full border border-border-strong px-4 py-2 text-sm hover:bg-surface">
          {t("manageOrders")}
        </Link>
        <Link href="/vendor/payouts" className="rounded-full border border-border-strong px-4 py-2 text-sm hover:bg-surface">
          {t("viewPayouts")}
        </Link>
        <Link href="/vendor/products" className="rounded-full border border-border-strong px-4 py-2 text-sm hover:bg-surface">
          {t("manageProducts")}
        </Link>
      </div>
    </div>
  );
}
