import Link from "next/link";
import { StoreHeader, StoreFooter } from "@/components/store/store-header";
import { ProductCard } from "@/components/catalog/product-card";
import { listCategories, listProducts } from "@/lib/services/catalog";
import { parseCatalogParams } from "@/lib/domain/catalog";

export default async function HomePage() {
  const [featured, newest, categories] = await Promise.all([
    listProducts(parseCatalogParams({ sort: "rating", page: "1" })),
    listProducts(parseCatalogParams({ sort: "newest", page: "1" })),
    listCategories(),
  ]);

  const top = featured.items.slice(0, 4);
  const fresh = newest.items.slice(0, 8);

  return (
    <>
      <StoreHeader />
      <main>
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-40 left-1/2 h-[40rem] w-[40rem] -translate-x-1/2 rounded-full opacity-25 blur-3xl"
            style={{ background: "radial-gradient(circle, oklch(0.80 0.13 85 / 0.55), transparent 60%)" }}
          />
          <div className="relative mx-auto max-w-[1200px] px-4 py-24 text-center md:px-6 md:py-32">
            <span className="rounded-full border border-gold/40 px-4 py-1 text-xs uppercase tracking-[0.25em] text-gold">
              Kurasi Premium
            </span>
            <h1 className="mx-auto mt-6 max-w-3xl font-display text-4xl font-semibold leading-tight tracking-tight text-fg sm:text-6xl">
              Barang istimewa dari <span className="text-gold-gradient">perajin pilihan</span>
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-balance text-muted">
              Lumora mempertemukan Anda dengan produk buatan tangan dari vendor independen terkurasi —
              dalam pengalaman berbelanja yang tenang dan mewah.
            </p>
            <div className="mt-8 flex items-center justify-center gap-3">
              <Link
                href="/shop"
                className="rounded-full bg-gold px-6 py-3 text-sm font-medium text-gold-foreground transition-opacity hover:opacity-90"
              >
                Jelajahi Katalog
              </Link>
              <Link
                href="/sell"
                className="rounded-full border border-border-strong px-6 py-3 text-sm font-medium text-fg transition-colors hover:border-gold hover:text-gold"
              >
                Mulai Berjualan
              </Link>
            </div>
          </div>
        </section>

        {/* Categories */}
        <section className="mx-auto max-w-[1200px] px-4 py-12 md:px-6">
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <Link
                key={c.id}
                href={`/shop?category=${c.slug}`}
                className="rounded-full border border-border-strong px-4 py-1.5 text-sm text-muted transition-colors hover:border-gold/50 hover:text-gold"
              >
                {c.name}
              </Link>
            ))}
          </div>
        </section>

        {/* Top rated */}
        {top.length > 0 ? (
          <section className="mx-auto max-w-[1200px] px-4 py-8 md:px-6">
            <div className="mb-5 flex items-end justify-between">
              <h2 className="font-display text-2xl font-semibold tracking-tight text-fg">Paling Dihargai</h2>
              <Link href="/shop?sort=rating" className="text-sm text-gold hover:underline">
                Lihat semua
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {top.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        ) : null}

        {/* New arrivals */}
        <section className="mx-auto max-w-[1200px] px-4 py-8 md:px-6">
          <div className="mb-5 flex items-end justify-between">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-fg">Terbaru</h2>
            <Link href="/shop" className="text-sm text-gold hover:underline">
              Lihat semua
            </Link>
          </div>
          {fresh.length === 0 ? (
            <p className="text-muted">Belum ada produk.</p>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {fresh.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </section>
      </main>
      <StoreFooter />
    </>
  );
}
