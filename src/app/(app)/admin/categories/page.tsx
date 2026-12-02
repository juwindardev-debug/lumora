import { requireRole } from "@/lib/auth/session";
import { listCategoriesWithCounts } from "@/lib/services/categories";
import { PageHeader } from "@/components/ui/page-header";
import { CategoriesManager } from "./categories-manager";

export const metadata = { title: "Kategori" };

export default async function AdminCategoriesPage() {
  await requireRole("admin");
  const rows = await listCategoriesWithCounts();

  return (
    <div>
      <PageHeader title="Kategori" description="Kelola kategori katalog produk." />
      <CategoriesManager rows={rows} />
    </div>
  );
}
