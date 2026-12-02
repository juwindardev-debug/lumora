import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { requireActiveVendor } from "@/lib/auth/session";
import { listAllCategories } from "@/lib/services/vendor-products";
import { createProductAction } from "@/lib/actions/products";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { ProductForm } from "../product-form";

export const metadata = { title: "New Product" };

export default async function NewProductPage() {
  const t = await getTranslations("vendorApp");
  await requireActiveVendor();
  const categories = await listAllCategories();

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title={t("newProduct")}
        description={t("productsDesc")}
        actions={
          <Link href="/vendor/products" className="text-sm text-muted hover:text-fg">
            {t("back")}
          </Link>
        }
      />
      <Card>
        <ProductForm action={createProductAction} categories={categories} submitLabel={t("formSave")} />
      </Card>
    </div>
  );
}
