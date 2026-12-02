import { notFound } from "next/navigation";
import { StoreHeader, StoreFooter } from "@/components/store/store-header";
import { ProductCard } from "@/components/catalog/product-card";
import { Badge } from "@/components/ui/badge";
import { getVendorStore } from "@/lib/services/catalog";

export async function generateMetadata({ params }: { params: Promise<{ vendorSlug: string }> }) {
  const { vendorSlug } = await params;
  const store = await getVendorStore(vendorSlug);
  return { title: store ? store.name : "Toko tidak ditemukan" };
}

export default async function StorePage({ params }: { params: Promise<{ vendorSlug: string }> }) {
  const { vendorSlug } = await params;
  const store = await getVendorStore(vendorSlug);
  if (!store || store.status !== "active") notFound();

  return (
    <>
      <StoreHeader />
      <main className="mx-auto max-w-[1200px] px-4 py-8 md:px-6">
        <div className="flex items-center gap-4 border-b border-border pb-8">
          <div className="grid h-16 w-16 place-items-center overflow-hidden rounded-full border border-border bg-surface-2">
            {store.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={store.logoUrl} alt={store.name} className="h-full w-full object-cover" />
            ) : (
              <span className="font-display text-2xl text-gold">{store.name.charAt(0)}</span>
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-2xl font-semibold tracking-tight text-fg">{store.name}</h1>
              <Badge tone="success">Toko resmi</Badge>
            </div>
            {store.description ? <p className="mt-1 max-w-2xl text-sm text-muted">{store.description}</p> : null}
            <p className="mt-1 text-xs text-muted">{store.products.length} produk</p>
          </div>
        </div>

        {store.products.length === 0 ? (
          <p className="mt-10 text-center text-muted">Toko ini belum memiliki produk aktif.</p>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {store.products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </main>
      <StoreFooter />
    </>
  );
}
