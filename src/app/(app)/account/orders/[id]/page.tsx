import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { CheckCircle2 } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { getOrderForBuyer } from "@/lib/services/orders";
import { formatIDR } from "@/lib/domain/money";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Detail Pesanan" };

function statusTone(status: string) {
  switch (status) {
    case "paid":
      return "info" as const;
    case "shipped":
      return "warning" as const;
    case "completed":
      return "success" as const;
    case "cancelled":
      return "danger" as const;
    default:
      return "neutral" as const;
  }
}

export default async function OrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ placed?: string }>;
}) {
  const { id } = await params;
  const { placed } = await searchParams;
  const session = await requireUser(`/account/orders/${id}`);
  const order = await getOrderForBuyer(id, session.user.id);
  if (!order) notFound();

  return (
    <div className="mx-auto max-w-3xl">
      {placed ? (
        <div className="mb-5 flex items-center gap-2 rounded-[var(--radius-md)] border border-success/30 bg-success/10 px-4 py-3 text-sm text-success">
          <CheckCircle2 className="h-4 w-4" />
          Pesanan berhasil dibuat. Terima kasih!
        </div>
      ) : null}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/account/orders" className="text-sm text-muted hover:text-fg">
            ← Semua pesanan
          </Link>
          <h1 className="mt-1 font-mono text-2xl font-semibold text-fg">{order.number}</h1>
          <p className="text-sm text-muted">
            {format(order.createdAt, "d MMMM yyyy, HH:mm", { locale: localeId })} · {order.paymentMethod.toUpperCase()}
          </p>
        </div>
        <Badge tone={statusTone(order.status)}>{order.status}</Badge>
      </div>

      <Card className="mb-4">
        <h2 className="mb-2 font-display text-base font-semibold text-fg">Alamat pengiriman</h2>
        <p className="text-sm text-fg">{order.shipping.recipient}</p>
        <p className="text-sm text-muted">
          {order.shipping.phone} · {order.shipping.line1}, {order.shipping.city}
          {order.shipping.postalCode ? ` ${order.shipping.postalCode}` : ""}
        </p>
      </Card>

      <div className="space-y-4">
        {order.subOrders.map((sub) => (
          <Card key={sub.id}>
            <div className="mb-3 flex items-center justify-between border-b border-border pb-3">
              <div>
                <Link href={`/store/${sub.vendorSlug}`} className="text-sm font-medium text-fg hover:text-gold">
                  {sub.vendorName}
                </Link>
                <div className="font-mono text-xs text-muted">{sub.number}</div>
              </div>
              <Badge tone={statusTone(sub.status)}>{sub.status}</Badge>
            </div>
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
            <dl className="mt-3 space-y-1 border-t border-border pt-2 text-xs text-muted">
              <div className="flex justify-between">
                <dt>Subtotal</dt>
                <dd className="tabular-nums">{formatIDR(sub.subtotalCents)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Komisi platform</dt>
                <dd className="tabular-nums">{formatIDR(sub.commissionCents)}</dd>
              </div>
              <div className="flex justify-between font-medium text-fg">
                <dt>Payout vendor</dt>
                <dd className="tabular-nums">{formatIDR(sub.payoutCents)}</dd>
              </div>
            </dl>
          </Card>
        ))}
      </div>

      <div className="mt-4 flex justify-between rounded-[var(--radius-lg)] border border-border bg-surface px-5 py-4 text-base font-medium">
        <span className="text-fg">Total pesanan</span>
        <span className="tabular-nums text-gold">{formatIDR(order.totalCents)}</span>
      </div>
    </div>
  );
}
