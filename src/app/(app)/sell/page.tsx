import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { vendors } from "@/lib/db/schema";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { ApplyForm } from "./apply-form";

export const metadata = { title: "Mulai Berjualan" };

export default async function SellPage() {
  const session = await requireUser("/sell");

  if (session.user.role === "vendor") redirect("/vendor");
  if (session.user.role === "admin") {
    return (
      <div>
        <PageHeader title="Mulai Berjualan" />
        <Card>
          <p className="text-sm text-muted">Akun admin tidak dapat mendaftar sebagai vendor.</p>
        </Card>
      </div>
    );
  }

  const [existing] = await db
    .select({ id: vendors.id })
    .from(vendors)
    .where(eq(vendors.userId, session.user.id))
    .limit(1);
  if (existing) redirect("/sell/pending");

  return (
    <div className="mx-auto max-w-xl">
      <PageHeader
        title="Buka toko Anda di Lumora"
        description="Isi detail toko. Pengajuan akan ditinjau admin sebelum toko aktif."
      />
      <Card>
        <ApplyForm />
      </Card>
      <ul className="mt-6 space-y-2 text-sm text-muted">
        <li>• Komisi platform transparan, dipotong per item.</li>
        <li>• Kelola produk, pesanan, dan pendapatan dari satu dasbor.</li>
        <li>• Pembayaran payout dicatat otomatis setiap sub-pesanan.</li>
      </ul>
    </div>
  );
}
