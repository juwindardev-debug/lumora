import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";

export const metadata = { title: "Produk" };

export default function VendorProductsPage() {
  return (
    <div>
      <PageHeader title="Produk" description="Kelola katalog produk toko Anda." />
      <Card>
        <p className="text-sm text-muted">Manajemen produk (CRUD, stok, gambar) hadir di milestone M2.</p>
      </Card>
    </div>
  );
}
