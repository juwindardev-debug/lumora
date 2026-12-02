import { eq, sql } from "drizzle-orm";
import { requireActiveVendor } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { payouts, products, subOrders } from "@/lib/db/schema";
import { formatIDR } from "@/lib/domain/money";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Dashboard Vendor" };

export default async function VendorDashboardPage() {
  const { vendor } = await requireActiveVendor();

  const [productCount] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(products)
    .where(eq(products.vendorId, vendor.id));

  const [sales] = await db
    .select({
      subtotal: sql<number>`coalesce(sum(${subOrders.subtotalCents}),0)::int`,
      commission: sql<number>`coalesce(sum(${subOrders.commissionCents}),0)::int`,
      payout: sql<number>`coalesce(sum(${subOrders.payoutCents}),0)::int`,
      orders: sql<number>`count(*)::int`,
    })
    .from(subOrders)
    .where(eq(subOrders.vendorId, vendor.id));

  const [pending] = await db
    .select({ amount: sql<number>`coalesce(sum(${payouts.amountCents}),0)::int` })
    .from(payouts)
    .where(sql`${payouts.vendorId} = ${vendor.id} AND ${payouts.status} = 'pending'`);

  const stats = [
    { label: "Produk", value: String(productCount?.n ?? 0) },
    { label: "Sub-pesanan", value: String(sales?.orders ?? 0) },
    { label: "Penjualan (gross)", value: formatIDR(sales?.subtotal ?? 0) },
    { label: "Komisi platform", value: formatIDR(sales?.commission ?? 0) },
    { label: "Pendapatan bersih", value: formatIDR(sales?.payout ?? 0) },
    { label: "Payout tertunda", value: formatIDR(pending?.amount ?? 0) },
  ];

  return (
    <div>
      <PageHeader
        title={vendor.name}
        description="Ringkasan toko Anda. Kelola produk & pesanan pada menu di samping."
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
      <p className="mt-6 text-sm text-muted">
        Manajemen produk lengkap tersedia pada milestone berikutnya (M2). Saat ini dasbor menampilkan
        data nyata dari pesanan yang sudah masuk.
      </p>
    </div>
  );
}
