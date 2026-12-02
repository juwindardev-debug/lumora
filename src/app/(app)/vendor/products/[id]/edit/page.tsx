import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { requireActiveVendor } from "@/lib/auth/session";
import { getVendorProduct, listAllCategories } from "@/lib/services/vendor-products";
import { updateProductAction } from "@/lib/actions/products";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { ProductForm } from "../../product-form";

export const metadata = { title: "Edit Product" };

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const t = await getTranslations("vendorApp");
  const { id } = await params;
  const { vendor } = await requireActiveVendor();
  const [product, categories] = await Promise.all([getVendorProduct(vendor.id, id), listAllCategories()]);
  if (!product) notFound();

  const action = updateProductAction.bind(null, product.id);

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title={t("editProduct")}
        description={product.name}
        actions={
          <Link href="/vendor/products" className="text-sm text-muted hover:text-fg">
            {t("back")}
          </Link>
        }
      />
      <Card>
        <ProductForm
          action={action}
          categories={categories}
          submitLabel={t("formSaveChanges")}
          defaults={{
            name: product.name,
            description: product.description ?? "",
            priceRupiah: Math.round(product.priceCents / 100),
            stock: product.stock,
            categoryId: product.categoryId ?? "",
            imageUrl: product.imageUrl ?? "",
          }}
        />
      </Card>
    </div>
  );
}
