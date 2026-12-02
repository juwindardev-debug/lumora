import Link from "next/link";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { vendors } from "@/lib/db/schema";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Status Pengajuan Toko" };

export default async function SellPendingPage() {
  const session = await requireUser("/sell/pending");

  const [vendor] = await db
    .select()
    .from(vendors)
    .where(eq(vendors.userId, session.user.id))
    .limit(1);

  if (!vendor) {
    return (
      <div className="mx-auto max-w-xl">
        <PageHeader title="Status Pengajuan Toko" />
        <Card>
          <p className="text-sm text-muted">
            Anda belum mengajukan toko.{" "}
            <Link href="/sell" className="text-gold hover:underline">
              Ajukan sekarang
            </Link>
            .
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="Status Pengajuan Toko" />
      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-display text-lg font-semibold text-fg">{vendor.name}</span>
          <Badge tone={vendor.status === "active" ? "success" : vendor.status === "suspended" ? "danger" : "warning"}>
            {vendor.status}
          </Badge>
        </div>
        {vendor.description ? <p className="text-sm text-muted">{vendor.description}</p> : null}
        <p className="text-sm text-muted">
          {vendor.status === "pending"
            ? "Pengajuan Anda sedang ditinjau admin. Anda akan bisa mengelola toko setelah disetujui."
            : vendor.status === "active"
              ? "Toko Anda aktif. Buka dasbor vendor untuk mulai berjualan."
              : "Toko Anda ditangguhkan. Hubungi admin untuk informasi lebih lanjut."}
        </p>
        {vendor.status === "active" ? (
          <Link href="/vendor" className="inline-block text-sm text-gold hover:underline">
            Buka dasbor vendor →
          </Link>
        ) : null}
      </Card>
    </div>
  );
}
