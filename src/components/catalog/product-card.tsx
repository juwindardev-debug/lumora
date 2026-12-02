import Link from "next/link";
import { formatIDR } from "@/lib/domain/money";
import type { ProductListItem } from "@/lib/services/catalog";
import { RatingStars } from "./rating-stars";

/** Product card for catalog grids and vendor store pages. */
export function ProductCard({ product }: { product: ProductListItem }) {
  return (
    <Link
      href={`/product/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface transition-colors hover:border-gold/40"
    >
      <div className="relative aspect-square overflow-hidden bg-surface-2">
        {product.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.imageUrl}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full place-items-center text-muted">Tanpa gambar</div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <span className="text-xs uppercase tracking-wide text-muted">{product.vendorName}</span>
        <h3 className="line-clamp-2 font-medium text-fg">{product.name}</h3>
        <div className="mt-auto flex items-center justify-between pt-1">
          <span className="font-medium text-gold tabular-nums">{formatIDR(product.priceCents)}</span>
          <RatingStars value={product.ratingAvg} count={product.ratingCount} size={12} showValue={false} />
        </div>
      </div>
    </Link>
  );
}
