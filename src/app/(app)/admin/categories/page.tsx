import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";

export const metadata = { title: "Kategori" };

export default function AdminCategoriesPage() {
  return (
    <div>
      <PageHeader title="Kategori" description="Kelola kategori katalog." />
      <Card>
        <p className="text-sm text-muted">Manajemen kategori hadir di milestone M5.</p>
      </Card>
    </div>
  );
}
