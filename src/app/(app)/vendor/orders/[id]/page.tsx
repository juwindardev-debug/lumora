import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { getTranslations } from "next-intl/server";
import { requireActiveVendor } from "@/lib/auth/session";
import { getVendorSubOrder } from "@/lib/services/vendor-orders";
import { formatIDR } from "@/lib/domain/money";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatusActions } from "../status-actions";

export const metadata = { title: "Order Detail" };

export default async function VendorOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const t = await getTranslations("vendorApp");
  const { id } = await params;
  const { vendor } = await requireActiveVendor();
  const sub = await getVendorSubOrder(vendor.id, id);
  if (!sub) notFound();

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/vendor/orders" className="text-sm text-muted hover:text-fg">
        {t("backToOrders")}
      </Link>
      <div className="mb-5 mt-1 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-mono text-2xl font-semibold text-fg">{sub.number}</h1>
          <p className="text-sm text-muted">
            {t("orderLabel")} {sub.orderNumber} · {format(sub.createdAt, "d MMMM yyyy, HH:mm", { locale: localeId })}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge tone={sub.status === "completed" ? "success" : sub.status === "cancelled" ? "danger" : "info"}>{sub.status}</Badge>
          <StatusActions subOrderId={sub.id} status={sub.status} />
        </div>
      </div>

      <Card className="mb-4">
        <h2 className="mb-2 font-display text-base font-semibold text-fg">{t("shipping")}</h2>
        <p className="text-sm text-fg">{sub.shipping.recipient}</p>
        <p className="text-sm text-muted">
          {sub.shipping.phone} · {sub.shipping.line1}, {sub.shipping.city}
          {sub.shipping.postalCode ? ` ${sub.shipping.postalCode}` : ""}
        </p>
      </Card>

      <Card>
        <h2 className="mb-3 font-display text-base font-semibold text-fg">{t("items")}</h2>
        <ul className="space-y-2">
          {sub.items.map((it) => (
            <li key={it.id} className="flex justify-between text-sm">
              <span className="text-fg">
                {it.productName} <span className="text-muted">× {it.quantity}</span>
              </span>
              <span className="tabular-nums text-muted">{formatIDR(it.lineTotalCents)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1 border-t border-border pt-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">{t("subtotal")}</dt>
            <dd className="tabular-nums text-fg">{formatIDR(sub.subtotalCents)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">{t("commission")}</dt>
            <dd className="tabular-nums text-muted">−{formatIDR(sub.commissionCents)}</dd>
          </div>
          <div className="flex justify-between text-base font-medium">
            <dt className="text-fg">{t("yourPayout")}</dt>
            <dd className="tabular-nums text-gold">{formatIDR(sub.payoutCents)}</dd>
          </div>
        </dl>
      </Card>
    </div>
  );
}
