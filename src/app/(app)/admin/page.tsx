import { sql } from "drizzle-orm";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { orders, subOrders, vendors } from "@/lib/db/schema";
import { formatIDR } from "@/lib/domain/money";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";

export const metadata = { title: "Dashboard Admin" };

export default async function AdminDashboardPage() {
  await requireRole("admin");

  const [vendorStats] = await db
    .select({
      total: sql<number>`count(*)::int`,
      active: sql<number>`count(*) filter (where ${vendors.status} = 'active')::int`,
      pending: sql<number>`count(*) filter (where ${vendors.status} = 'pending')::int`,
    })
    .from(vendors);

  const [platform] = await db
    .select({
      gmv: sql<number>`coalesce(sum(${subOrders.subtotalCents}),0)::int`,
      commission: sql<number>`coalesce(sum(${subOrders.commissionCents}),0)::int`,
    })
    .from(subOrders);

  const [orderCount] = await db.select({ n: sql<number>`count(*)::int` }).from(orders);

  const stats = [
    { label: "Vendor total", value: String(vendorStats?.total ?? 0) },
    { label: "Aktif", value: String(vendorStats?.active ?? 0) },
    { label: "Menunggu persetujuan", value: String(vendorStats?.pending ?? 0) },
    { label: "Pesanan", value: String(orderCount?.n ?? 0) },
    { label: "GMV", value: formatIDR(platform?.gmv ?? 0) },
    { label: "Komisi platform", value: formatIDR(platform?.commission ?? 0) },
  ];

  return (
    <div>
      <PageHeader title="Dashboard Admin" description="Ringkasan marketplace: vendor, pesanan, GMV, dan komisi platform." />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((s) => (
          <Card key={s.label}>
            <div className="text-xs uppercase tracking-wide text-muted">{s.label}</div>
            <div className="mt-1 font-display text-2xl font-semibold text-fg tabular-nums">{s.value}</div>
          </Card>
        ))}
      </div>
    </div>
  );
}
