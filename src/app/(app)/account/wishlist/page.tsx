import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { requireUser } from "@/lib/auth/session";
import { listWishlist } from "@/lib/services/wishlist";
import { formatIDR } from "@/lib/domain/money";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { WishlistRemove } from "./wishlist-remove";

export const metadata = { title: "Wishlist" };

export default async function WishlistPage() {
  const t = await getTranslations("wishlist");
  const session = await requireUser("/account/wishlist");
  const rows = await listWishlist(session.user.id);

  return (
    <div>
      <PageHeader title={t("title")} description={t("subtitle")} />
      {rows.length === 0 ? (
        <Card>
          <p className="text-sm text-muted">
            {t("empty")}{" "}
            <Link href="/shop" className="text-gold hover:underline">
              {t("browse")}
            </Link>
            .
          </p>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {rows.map((r) => (
            <Card key={r.productId} className="flex items-center gap-3">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-[var(--radius-sm)] bg-surface-2">
                {r.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.imageUrl} alt={r.name} className="h-full w-full object-cover" />
                ) : null}
              </div>
              <div className="min-w-0 flex-1">
                <Link href={`/product/${r.slug}`} className="line-clamp-1 text-sm font-medium text-fg hover:text-gold">
                  {r.name}
                </Link>
                <div className="text-xs text-muted">{r.vendorName}</div>
                <div className="mt-0.5 flex items-center gap-2">
                  <span className="text-sm font-medium text-gold tabular-nums">{formatIDR(r.priceCents)}</span>
                  {!r.isActive ? <Badge tone="danger">—</Badge> : null}
                </div>
              </div>
              <WishlistRemove productId={r.productId} />
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
