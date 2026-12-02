import { requireActiveVendor } from "@/lib/auth/session";
import { listVendorProducts } from "@/lib/services/vendor-products";
import { PageHeader } from "@/components/ui/page-header";
import { ProductsTable } from "./products-table";

export const metadata = { title: "Produk" };

export default async function VendorProductsPage() {
  const { vendor } = await requireActiveVendor();
  const rows = await listVendorProducts(vendor.id);

  return (
    <div>
      <PageHeader
        title="Produk"
        description="Kelola katalog produk toko Anda — tambah, ubah, aktif/nonaktifkan, atau hapus."
      />
      <ProductsTable rows={rows} />
    </div>
  );
}
