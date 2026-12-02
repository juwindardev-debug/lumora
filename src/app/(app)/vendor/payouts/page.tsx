import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";

export const metadata = { title: "Pendapatan & Payout" };

export default function VendorPayoutsPage() {
  return (
    <div>
      <PageHeader title="Pendapatan & Payout" description="Rincian penjualan bersih setelah komisi." />
      <Card>
        <p className="text-sm text-muted">Rincian payout per periode hadir di milestone M4.</p>
      </Card>
    </div>
  );
}
