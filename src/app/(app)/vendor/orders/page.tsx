import Link from "next/link";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { getTranslations } from "next-intl/server";
import { requireActiveVendor } from "@/lib/auth/session";
import { listVendorSubOrders } from "@/lib/services/vendor-orders";
import { formatIDR } from "@/lib/domain/money";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { StatusActions } from "./status-actions";

export const metadata = { title: "Incoming Orders" };

function tone(status: string) {
  return status === "completed" ? "success" : status === "cancelled" ? "danger" : status === "shipped" ? "warning" : "info";
}

export default async function VendorOrdersPage() {
  const t = await getTranslations("vendorApp");
  const { vendor } = await requireActiveVendor();
  const rows = await listVendorSubOrders(vendor.id);

  return (
    <div>
      <PageHeader title={t("ordersTitle")} description={t("ordersDesc")} />

      {rows.length === 0 ? (
        <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-12 text-center text-muted">
          {t("emptyOrders")}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-[var(--radius-lg)] border border-border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                <th className="px-4 py-3 font-medium">{t("colSubOrder")}</th>
                <th className="px-4 py-3 font-medium">{t("colBuyer")}</th>
                <th className="px-4 py-3 font-medium">{t("colDate")}</th>
                <th className="px-4 py-3 font-medium">{t("colTotal")}</th>
                <th className="px-4 py-3 font-medium">{t("colPayout")}</th>
                <th className="px-4 py-3 font-medium">{t("colStatus")}</th>
                <th className="px-4 py-3 font-medium">{t("colActions")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-border/60 last:border-0">
                  <td className="px-4 py-3">
                    <Link href={`/vendor/orders/${r.id}`} className="font-mono text-xs text-fg hover:text-gold">
                      {r.number}
                    </Link>
                    <div className="text-xs text-muted">{t("itemsCount", { count: r.itemCount })}</div>
                  </td>
                  <td className="px-4 py-3 text-muted">{r.buyerName}</td>
                  <td className="px-4 py-3 text-muted">{format(r.createdAt, "d MMM yyyy", { locale: localeId })}</td>
                  <td className="px-4 py-3 tabular-nums text-fg">{formatIDR(r.subtotalCents)}</td>
                  <td className="px-4 py-3 tabular-nums text-gold">{formatIDR(r.payoutCents)}</td>
                  <td className="px-4 py-3">
                    <Badge tone={tone(r.status)}>{r.status}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <StatusActions subOrderId={r.id} status={r.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
