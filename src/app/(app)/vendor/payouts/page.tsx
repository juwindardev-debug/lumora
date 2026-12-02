import { getTranslations } from "next-intl/server";
import { requireActiveVendor } from "@/lib/auth/session";
import { getVendorRevenueRows, listVendorPayouts } from "@/lib/services/vendor-orders";
import { aggregateDailyRevenue } from "@/lib/domain/vendor-orders";
import { formatIDR } from "@/lib/domain/money";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RevenueChartLazy as RevenueChart } from "@/components/vendor/revenue-chart-lazy";

export const metadata = { title: "Revenue & Payouts" };

export default async function VendorPayoutsPage() {
  const t = await getTranslations("vendorApp");
  const { vendor } = await requireActiveVendor();
  const [revenueRows, payoutRows] = await Promise.all([
    getVendorRevenueRows(vendor.id, 30),
    listVendorPayouts(vendor.id),
  ]);
  const revenue = aggregateDailyRevenue(revenueRows, 30);

  const pending = payoutRows.filter((p) => p.status === "pending").reduce((s, p) => s + p.amountCents, 0);
  const paid = payoutRows.filter((p) => p.status === "paid").reduce((s, p) => s + p.amountCents, 0);

  return (
    <div>
      <PageHeader title={t("payoutsTitle")} description={t("payoutsDesc")} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: t("sales30"), value: formatIDR(revenue.totals.gross) },
          { label: t("commission30"), value: formatIDR(revenue.totals.commission) },
          { label: t("payoutPending"), value: formatIDR(pending) },
          { label: t("payoutPaid"), value: formatIDR(paid) },
        ].map((s) => (
          <Card key={s.label}>
            <div className="text-xs uppercase tracking-wide text-muted">{s.label}</div>
            <div className="mt-1 font-display text-xl font-semibold text-fg tabular-nums">{s.value}</div>
          </Card>
        ))}
      </div>

      <Card className="mt-4">
        <h2 className="mb-4 font-display text-lg font-semibold text-fg">{t("trendTitle")}</h2>
        <RevenueChart data={revenue.series.map((p) => ({ date: p.date, gross: p.gross, payout: p.payout }))} />
      </Card>

      <Card className="mt-4 p-0">
        <div className="border-b border-border px-4 py-3">
          <h2 className="font-display text-lg font-semibold text-fg">{t("payoutDetail")}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                <th className="px-4 py-3 font-medium">{t("colSubOrderNo")}</th>
                <th className="px-4 py-3 font-medium">{t("colDate")}</th>
                <th className="px-4 py-3 font-medium">{t("commission")}</th>
                <th className="px-4 py-3 font-medium">{t("colNet")}</th>
                <th className="px-4 py-3 font-medium">{t("colStatus")}</th>
              </tr>
            </thead>
            <tbody>
              {payoutRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-muted">
                    {t("emptyPayouts")}
                  </td>
                </tr>
              ) : (
                payoutRows.map((p) => (
                  <tr key={p.id} className="border-b border-border/60 last:border-0">
                    <td className="px-4 py-3 font-mono text-xs text-fg">{p.subOrderNumber}</td>
                    <td className="px-4 py-3 text-muted">{format(p.createdAt, "d MMM yyyy", { locale: localeId })}</td>
                    <td className="px-4 py-3 tabular-nums text-muted">{formatIDR(p.commissionCents)}</td>
                    <td className="px-4 py-3 tabular-nums text-gold">{formatIDR(p.amountCents)}</td>
                    <td className="px-4 py-3">
                      <Badge tone={p.status === "paid" ? "success" : "warning"}>{p.status}</Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
