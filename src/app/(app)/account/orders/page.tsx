import Link from "next/link";
import { desc, eq, inArray } from "drizzle-orm";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { orders, subOrders } from "@/lib/db/schema";
import { formatIDR } from "@/lib/domain/money";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Pesanan Saya" };

export default async function AccountOrdersPage() {
  const session = await requireUser("/account/orders");

  const rows = await db
    .select()
    .from(orders)
    .where(eq(orders.userId, session.user.id))
    .orderBy(desc(orders.createdAt));

  const orderIds = rows.map((o) => o.id);
  const subs = orderIds.length
    ? await db.select().from(subOrders).where(inArray(subOrders.orderId, orderIds))
    : [];
  const subsByOrder = new Map<string, number>();
  for (const s of subs) subsByOrder.set(s.orderId, (subsByOrder.get(s.orderId) ?? 0) + 1);

  return (
    <div>
      <PageHeader
        title="Pesanan Saya"
        description="Riwayat pesanan Anda. Setiap pesanan lintas-vendor dipecah menjadi sub-pesanan per toko."
      />

      {rows.length === 0 ? (
        <Card>
          <p className="text-sm text-muted">
            Belum ada pesanan.{" "}
            <Link href="/shop" className="text-gold hover:underline">
              Mulai belanja
            </Link>
            .
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {rows.map((o) => (
            <Link key={o.id} href={`/account/orders/${o.id}`} className="block">
              <Card className="flex flex-wrap items-center justify-between gap-4 transition-colors hover:border-gold/40">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm text-fg">{o.number}</span>
                    <Badge tone={o.status === "paid" ? "success" : o.status === "cancelled" ? "danger" : "warning"}>
                      {o.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted">
                    {o.createdAt.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}
                    {" · "}
                    {subsByOrder.get(o.id) ?? 0} sub-pesanan
                  </p>
                </div>
                <div className="text-right">
                  <div className="font-medium text-gold">{formatIDR(o.totalCents)}</div>
                  <div className="text-xs text-muted">{o.paymentMethod.toUpperCase()}</div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
