import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";

export const metadata = { title: "Pesanan Masuk" };

export default function VendorOrdersPage() {
  return (
    <div>
      <PageHeader title="Pesanan Masuk" description="Kelola sub-pesanan untuk toko Anda." />
      <Card>
        <p className="text-sm text-muted">Manajemen status pesanan hadir di milestone M4.</p>
      </Card>
    </div>
  );
}
