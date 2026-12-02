import Link from "next/link";
import { StoreHeader, StoreFooter } from "@/components/store/store-header";
import { CatalogControls, ClearSearchChip } from "@/components/catalog/catalog-controls";
import { ProductCard } from "@/components/catalog/product-card";
import { listCategories, listProducts } from "@/lib/services/catalog";
import { catalogParamsToQuery, parseCatalogParams } from "@/lib/domain/catalog";

export const metadata = { title: "Katalog" };

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const params = parseCatalogParams(sp);
  const [{ items, total, page, totalPages }, categories] = await Promise.all([
    listProducts(params),
    listCategories(),
  ]);

  const buildPageHref = (p: number) =>
    `/shop?${catalogParamsToQuery({ ...params, page: p })}`;

  return (
    <>
      <StoreHeader />
      <main className="mx-auto max-w-[1200px] px-4 py-8 md:px-6">
        <div className="mb-6 flex flex-col gap-2">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-fg">Katalog</h1>
          <p className="text-sm text-muted">
            {total} produk{params.q ? " untuk pencarian " : ""}
            <ClearSearchChip q={params.q} />
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-[220px_1fr]">
          <CatalogControls
            categories={categories}
            current={{
              category: params.category,
              minPrice: params.minPriceCents != null ? String(params.minPriceCents / 100) : "",
              maxPrice: params.maxPriceCents != null ? String(params.maxPriceCents / 100) : "",
              minRating: params.minRating != null ? String(params.minRating) : "",
              sort: params.sort,
            }}
          />

          <div>
            {items.length === 0 ? (
              <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-12 text-center">
                <p className="text-muted">Tidak ada produk yang cocok dengan filter Anda.</p>
                <Link href="/shop" className="mt-3 inline-block text-sm text-gold hover:underline">
                  Reset filter
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {items.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}

            {totalPages > 1 ? (
              <nav className="mt-8 flex items-center justify-center gap-2" aria-label="Paginasi">
                <Link
                  href={buildPageHref(page - 1)}
                  aria-disabled={page <= 1}
                  className={`rounded-full border border-border-strong px-4 py-1.5 text-sm ${
                    page <= 1 ? "pointer-events-none opacity-40" : "hover:bg-surface"
                  }`}
                >
                  Sebelumnya
                </Link>
                <span className="px-2 text-sm text-muted">
                  Halaman {page} / {totalPages}
                </span>
                <Link
                  href={buildPageHref(page + 1)}
                  aria-disabled={page >= totalPages}
                  className={`rounded-full border border-border-strong px-4 py-1.5 text-sm ${
                    page >= totalPages ? "pointer-events-none opacity-40" : "hover:bg-surface"
                  }`}
                >
                  Berikutnya
                </Link>
              </nav>
            ) : null}
          </div>
        </div>
      </main>
      <StoreFooter />
    </>
  );
}
