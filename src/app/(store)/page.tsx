import Link from "next/link";
import { StoreHeader, StoreFooter } from "@/components/store/store-header";
import { ProductCard } from "@/components/catalog/product-card";
import { Marquee } from "@/components/landing/marquee";
import { Reveal } from "@/components/landing/reveal";
import { Hero3D } from "@/components/landing/hero-3d";
import { ScrollFX } from "@/components/landing/scroll-fx";
import { listCategories, listProducts, listFeaturedVendors } from "@/lib/services/catalog";
import { parseCatalogParams } from "@/lib/domain/catalog";

const MARQUEE = ["Buatan Tangan", "Kurasi Pilihan", "Pewarna Alami", "Edisi Terbatas", "Perajin Lokal", "Premium"];

export default async function HomePage() {
  const [featured, newest, categories, vendorList] = await Promise.all([
    listProducts(parseCatalogParams({ sort: "rating", page: "1" })),
    listProducts(parseCatalogParams({ sort: "newest", page: "1" })),
    listCategories(),
    listFeaturedVendors(4),
  ]);

  const top = featured.items.slice(0, 4);
  const fresh = newest.items.slice(0, 8);

  return (
    <>
      <ScrollFX />
      <StoreHeader />
      <main>
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-40 left-1/2 h-[44rem] w-[44rem] -translate-x-1/2 rounded-full opacity-25 blur-3xl"
            style={{ background: "radial-gradient(circle, oklch(0.80 0.13 85 / 0.55), transparent 62%)" }}
          />
          <div className="relative mx-auto grid max-w-[1200px] items-center gap-8 px-4 py-20 md:grid-cols-2 md:px-6 md:py-28">
            <div className="text-center md:text-left">
              <span className="rounded-full border border-gold/40 px-4 py-1 text-xs uppercase tracking-[0.25em] text-gold">
                Kurasi Premium
              </span>
              <h1 className="mt-6 font-display text-4xl font-semibold leading-[1.05] tracking-tight text-fg sm:text-6xl">
                Barang istimewa dari <span className="text-gold-gradient">perajin pilihan</span>
              </h1>
              <p className="mx-auto mt-5 max-w-lg text-balance text-muted md:mx-0">
                Lumora mempertemukan Anda dengan produk buatan tangan dari vendor independen
                terkurasi — dalam pengalaman berbelanja yang tenang dan mewah.
              </p>
              <div className="mt-8 flex items-center justify-center gap-3 md:justify-start">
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
            <div className="relative h-[320px] w-full md:h-[420px]" data-parallax="0.12">
              <Hero3D />
            </div>
          </div>
        </section>

        <Marquee items={MARQUEE} />

        {/* Categories */}
        <section className="mx-auto max-w-[1200px] px-4 py-12 md:px-6">
          <div className="flex flex-wrap justify-center gap-2">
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
            <Reveal className="mb-5 flex items-end justify-between">
              <div>
                <h2 className="font-display text-2xl font-semibold tracking-tight text-fg">Paling Dihargai</h2>
                <p className="text-sm text-muted">Produk dengan rating tertinggi dari pembeli.</p>
              </div>
              <Link href="/shop?sort=rating" className="text-sm text-gold hover:underline">
                Lihat semua
              </Link>
            </Reveal>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {top.map((p, i) => (
                <Reveal key={p.id} delay={i * 0.06}>
                  <ProductCard product={p} />
                </Reveal>
              ))}
            </div>
          </section>
        ) : null}

        {/* Featured vendors */}
        {vendorList.length > 0 ? (
          <section className="mx-auto max-w-[1200px] px-4 py-8 md:px-6">
            <Reveal className="mb-5">
              <h2 className="font-display text-2xl font-semibold tracking-tight text-fg">Vendor Unggulan</h2>
              <p className="text-sm text-muted">Toko terkurasi dengan koleksi terlengkap.</p>
            </Reveal>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {vendorList.map((v, i) => (
                <Reveal key={v.id} delay={i * 0.06}>
                  <Link
                    href={`/store/${v.slug}`}
                    className="flex h-full flex-col rounded-[var(--radius-lg)] border border-border bg-surface p-5 transition-colors hover:border-gold/40"
                  >
                    <div className="grid h-12 w-12 place-items-center rounded-full border border-border bg-surface-2 font-display text-xl text-gold">
                      {v.name.charAt(0)}
                    </div>
                    <div className="mt-3 font-medium text-fg">{v.name}</div>
                    <p className="mt-1 line-clamp-2 flex-1 text-sm text-muted">{v.description ?? "Toko terkurasi Lumora."}</p>
                    <span className="mt-3 text-xs uppercase tracking-wide text-gold">{v.productCount} produk</span>
                  </Link>
                </Reveal>
              ))}
            </div>
          </section>
        ) : null}

        {/* New arrivals */}
        <section className="mx-auto max-w-[1200px] px-4 py-8 md:px-6">
          <Reveal className="mb-5 flex items-end justify-between">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-fg">Terbaru</h2>
            <Link href="/shop" className="text-sm text-gold hover:underline">
              Lihat semua
            </Link>
          </Reveal>
          {fresh.length === 0 ? (
            <p className="text-muted">Belum ada produk.</p>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {fresh.map((p, i) => (
                <Reveal key={p.id} delay={(i % 4) * 0.06}>
                  <ProductCard product={p} />
                </Reveal>
              ))}
            </div>
          )}
        </section>

        {/* CTA / testimonial */}
        <section className="mx-auto max-w-[1200px] px-4 py-16 md:px-6">
          <Reveal>
            <div className="relative overflow-hidden rounded-[var(--radius-xl)] border border-border bg-surface px-6 py-14 text-center">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 opacity-30"
                style={{ background: "radial-gradient(circle at 50% 0%, oklch(0.80 0.13 85 / 0.35), transparent 60%)" }}
              />
              <blockquote className="relative mx-auto max-w-2xl font-display text-2xl font-medium leading-snug text-fg sm:text-3xl">
                “Setiap benda punya cerita — dan Lumora membawanya ke tangan Anda.”
              </blockquote>
              <p className="relative mt-4 text-sm uppercase tracking-[0.25em] text-gold">Filosofi Lumora</p>
              <Link
                href="/shop"
                className="relative mt-8 inline-block rounded-full bg-gold px-7 py-3 text-sm font-medium text-gold-foreground hover:opacity-90"
              >
                Mulai Menjelajah
              </Link>
            </div>
          </Reveal>
        </section>
      </main>
      <StoreFooter />
    </>
  );
}
