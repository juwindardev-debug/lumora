import Link from "next/link";
import { requireRole } from "@/lib/auth/session";
import { platformStats, platformRevenueRows, topVendors } from "@/lib/services/admin";
import { aggregateDailyRevenue } from "@/lib/domain/vendor-orders";
import { formatIDR } from "@/lib/domain/money";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PlatformChartLazy as PlatformChart } from "@/components/admin/platform-chart-lazy";

export const metadata = { title: "Dashboard Admin" };

export default async function AdminDashboardPage() {
  await requireRole("admin");
  const [stats, rows, top] = await Promise.all([
    platformStats(),
    platformRevenueRows(30),
    topVendors(5),
  ]);

  // Reuse the pure aggregator: gmv == gross, commission == commission.
  const rev = aggregateDailyRevenue(rows, 30);

  const cards = [
    { label: "GMV", value: formatIDR(stats.gmv), tone: "gold" as const },
    { label: "Komisi platform", value: formatIDR(stats.commission), tone: "success" as const },
    { label: "Payout vendor", value: formatIDR(stats.payout) },
    { label: "Pesanan", value: String(stats.orders) },
    { label: "Vendor aktif", value: `${stats.vendors.active}/${stats.vendors.total}` },
    { label: "Menunggu approval", value: String(stats.vendors.pending), tone: stats.vendors.pending > 0 ? ("warning" as const) : undefined },
  ];

  return (
    <div>
      <PageHeader
        title="Dashboard Admin"
        description="Ringkasan platform: GMV, komisi, pesanan, dan vendor."
        actions={
          <Link href="/admin/vendors" className="rounded-full border border-border-strong px-4 py-2 text-sm hover:bg-surface">
            Kelola vendor
          </Link>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <Card key={c.label}>
            <div className="flex items-center justify-between">
              <div className="text-xs uppercase tracking-wide text-muted">{c.label}</div>
              {c.tone ? <Badge tone={c.tone}>•</Badge> : null}
            </div>
            <div className="mt-1 font-display text-2xl font-semibold text-fg tabular-nums">{c.value}</div>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_320px]">
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-fg">GMV & komisi (30 hari)</h2>
            <div className="flex items-center gap-4 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: "oklch(0.62 0.18 300)" }} /> GMV
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-gold" /> Komisi
              </span>
            </div>
          </div>
          <PlatformChart data={rev.series.map((p) => ({ date: p.date, gmv: p.gross, commission: p.commission }))} />
        </Card>

        <Card>
          <h2 className="mb-3 font-display text-lg font-semibold text-fg">Top vendor</h2>
          <ul className="space-y-3">
            {top.map((v, i) => (
              <li key={v.id} className="flex items-center justify-between gap-2 text-sm">
                <div className="flex items-center gap-2">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-surface-2 text-xs text-muted">{i + 1}</span>
                  <div>
                    <div className="font-medium text-fg">{v.name}</div>
                    <div className="text-xs text-muted">{v.orders} sub-pesanan</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="tabular-nums text-gold">{formatIDR(v.gmv)}</div>
                  <div className="text-xs text-muted">komisi {formatIDR(v.commission)}</div>
                </div>
              </li>
            ))}
            {top.length === 0 ? <li className="text-sm text-muted">Belum ada data.</li> : null}
          </ul>
        </Card>
      </div>
    </div>
  );
}
