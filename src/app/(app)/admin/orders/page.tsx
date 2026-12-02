import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";

export const metadata = { title: "Pantau Pesanan" };

export default function AdminOrdersPage() {
  return (
    <div>
      <PageHeader title="Pantau Pesanan" description="Semua pesanan lintas vendor." />
      <Card>
        <p className="text-sm text-muted">Pemantauan pesanan lengkap hadir di milestone M5.</p>
      </Card>
    </div>
  );
}
