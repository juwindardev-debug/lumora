import { getTranslations } from "next-intl/server";
import { requireRole } from "@/lib/auth/session";
import { listCategoriesWithCounts } from "@/lib/services/categories";
import { PageHeader } from "@/components/ui/page-header";
import { CategoriesManager } from "./categories-manager";

export const metadata = { title: "Categories" };

export default async function AdminCategoriesPage() {
  const t = await getTranslations("adminApp");
  await requireRole("admin");
  const rows = await listCategoriesWithCounts();

  return (
    <div>
      <PageHeader title={t("categoriesTitle")} description={t("categoriesDesc")} />
      <CategoriesManager rows={rows} />
    </div>
  );
}
