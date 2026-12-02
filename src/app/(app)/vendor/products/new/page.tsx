import Link from "next/link";
import { requireActiveVendor } from "@/lib/auth/session";
import { listAllCategories } from "@/lib/services/vendor-products";
import { createProductAction } from "@/lib/actions/products";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { ProductForm } from "../product-form";

export const metadata = { title: "Produk Baru" };

export default async function NewProductPage() {
  await requireActiveVendor();
  const categories = await listAllCategories();

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Produk Baru"
        description="Tambahkan produk ke katalog toko Anda."
        actions={
          <Link href="/vendor/products" className="text-sm text-muted hover:text-fg">
            ← Kembali
          </Link>
        }
      />
      <Card>
        <ProductForm action={createProductAction} categories={categories} submitLabel="Simpan produk" />
      </Card>
    </div>
  );
}
