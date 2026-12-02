import { getTranslations } from "next-intl/server";
import { requireActiveVendor } from "@/lib/auth/session";
import { listVendorProducts } from "@/lib/services/vendor-products";
import { PageHeader } from "@/components/ui/page-header";
import { ProductsTable } from "./products-table";

export const metadata = { title: "Products" };

export default async function VendorProductsPage() {
  const t = await getTranslations("vendorApp");
  const { vendor } = await requireActiveVendor();
  const rows = await listVendorProducts(vendor.id);

  return (
    <div>
      <PageHeader title={t("productsTitle")} description={t("productsDesc")} />
      <ProductsTable rows={rows} />
    </div>
  );
}
