import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { StoreHeader, StoreFooter } from "@/components/store/store-header";
import { RatingStars } from "@/components/catalog/rating-stars";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { getProductBySlug } from "@/lib/services/catalog";
import { getSession } from "@/lib/auth/session";
import { isWishlisted } from "@/lib/services/wishlist";
import { formatIDR } from "@/lib/domain/money";
import { ProductGallery } from "./product-gallery";
import { AddToCartButton } from "./add-to-cart-button";
import { WishlistButton } from "./wishlist-button";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  return { title: product ? product.name : "Product" };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const t = await getTranslations("product");
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product || !product.isActive) notFound();

  const session = await getSession();
  const isLoggedIn = !!session?.user;
  const inStock = product.stock > 0;
  const wishlisted = isLoggedIn ? await isWishlisted(session!.user.id, product.id) : false;

  return (
    <>
      <StoreHeader />
      <main className="mx-auto max-w-[1200px] px-4 py-8 md:px-6">
        <nav className="mb-4 text-sm text-muted" aria-label="Breadcrumb">
          <Link href="/shop" className="hover:text-fg">
            {t("catalog")}
          </Link>
          {product.categorySlug ? (
            <>
              {" / "}
              <Link href={`/shop?category=${product.categorySlug}`} className="hover:text-fg">
                {product.categoryName}
              </Link>
            </>
          ) : null}
        </nav>

        <div className="grid gap-10 md:grid-cols-2">
          <ProductGallery
            name={product.name}
            images={
              product.images.length > 0
                ? product.images
                : product.imageUrl
                  ? [{ id: "main", url: product.imageUrl }]
                  : []
            }
          />

          <div className="flex flex-col">
            <Link href={`/store/${product.vendorSlug}`} className="text-xs uppercase tracking-wide text-muted hover:text-gold">
              {product.vendorName}
            </Link>
            <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-fg">{product.name}</h1>
            <div className="mt-2">
              <RatingStars value={product.ratingAvg} count={product.ratingCount} />
            </div>

            <div className="mt-4 font-display text-3xl font-semibold text-gold tabular-nums">{formatIDR(product.priceCents)}</div>

            <div className="mt-2">
              {inStock ? <Badge tone="success">{t("stockAvailable", { count: product.stock })}</Badge> : <Badge tone="danger">{t("outOfStock")}</Badge>}
            </div>

            {product.description ? <p className="mt-5 text-sm leading-relaxed text-muted">{product.description}</p> : null}

            <div className="mt-6 flex items-center gap-3">
              <div className="flex-1">
                <AddToCartButton productId={product.id} inStock={inStock} isLoggedIn={isLoggedIn} />
              </div>
              <WishlistButton productId={product.id} initial={wishlisted} isLoggedIn={isLoggedIn} />
            </div>
            <p className="mt-2 text-center text-xs text-muted">{t("checkoutNote")}</p>
          </div>
        </div>

        <div className="mt-12">
          <Tabs defaultValue="description">
            <TabsList>
              <TabsTrigger value="description">{t("description")}</TabsTrigger>
              <TabsTrigger value="reviews">{t("reviews", { count: product.ratingCount })}</TabsTrigger>
            </TabsList>
            <TabsContent value="description">
              <p className="max-w-2xl whitespace-pre-line text-sm leading-relaxed text-muted">
                {product.description || t("noDescription")}
              </p>
            </TabsContent>
            <TabsContent value="reviews">
              {product.reviews.length === 0 ? (
                <p className="text-sm text-muted">{t("noReviews")}</p>
              ) : (
                <ul className="space-y-4">
                  {product.reviews.map((r) => (
                    <li key={r.id} className="rounded-[var(--radius-lg)] border border-border bg-surface p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-fg">{r.authorName}</span>
                        <span className="text-xs text-muted">
                          {format(r.createdAt, "d MMM yyyy", { locale: localeId })}
                        </span>
                      </div>
                      <div className="mt-1">
                        <RatingStars value={r.rating} showValue={false} size={12} />
                      </div>
                      {r.body ? <p className="mt-2 text-sm text-muted">{r.body}</p> : null}
                    </li>
                  ))}
                </ul>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </main>
      <StoreFooter />
    </>
  );
}
