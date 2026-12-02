import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { requireRole } from "@/lib/auth/session";
import { listAllOrders } from "@/lib/services/admin";
import { formatIDR } from "@/lib/domain/money";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Pantau Pesanan" };

function tone(status: string) {
  return status === "paid" ? "success" : status === "cancelled" ? "danger" : "warning";
}

export default async function AdminOrdersPage() {
  await requireRole("admin");
  const rows = await listAllOrders();
  const total = rows.reduce((s, r) => s + (r.status === "cancelled" ? 0 : r.totalCents), 0);

  return (
    <div>
      <PageHeader title="Pantau Pesanan" description="Semua pesanan lintas vendor di platform." />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Card>
          <div className="text-xs uppercase tracking-wide text-muted">Total pesanan</div>
          <div className="mt-1 font-display text-2xl font-semibold text-fg tabular-nums">{rows.length}</div>
        </Card>
        <Card>
          <div className="text-xs uppercase tracking-wide text-muted">Nilai (non-cancelled)</div>
          <div className="mt-1 font-display text-2xl font-semibold text-gold tabular-nums">{formatIDR(total)}</div>
        </Card>
      </div>

      <Card className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                <th className="px-4 py-3 font-medium">No. pesanan</th>
                <th className="px-4 py-3 font-medium">Pembeli</th>
                <th className="px-4 py-3 font-medium">Tanggal</th>
                <th className="px-4 py-3 font-medium">Sub-order</th>
                <th className="px-4 py-3 font-medium">Total</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted">
                    Belum ada pesanan.
                  </td>
                </tr>
              ) : (
                rows.map((o) => (
                  <tr key={o.id} className="border-b border-border/60 last:border-0">
                    <td className="px-4 py-3 font-mono text-xs text-fg">{o.number}</td>
                    <td className="px-4 py-3">
                      <div className="text-fg">{o.buyerName}</div>
                      <div className="text-xs text-muted">{o.buyerEmail}</div>
                    </td>
                    <td className="px-4 py-3 text-muted">{format(o.createdAt, "d MMM yyyy", { locale: localeId })}</td>
                    <td className="px-4 py-3 tabular-nums text-muted">{o.subOrderCount}</td>
                    <td className="px-4 py-3 tabular-nums text-fg">{formatIDR(o.totalCents)}</td>
                    <td className="px-4 py-3">
                      <Badge tone={tone(o.status)}>{o.status}</Badge>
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
