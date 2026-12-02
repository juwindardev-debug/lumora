import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { products, wishlistItems } from "@/lib/db/schema";
import { formatIDR } from "@/lib/domain/money";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";

export const metadata = { title: "Wishlist" };

export default async function WishlistPage() {
  const session = await requireUser("/account/wishlist");

  const rows = await db
    .select({
      id: wishlistItems.id,
      productName: products.name,
      priceCents: products.priceCents,
      slug: products.slug,
    })
    .from(wishlistItems)
    .innerJoin(products, eq(products.id, wishlistItems.productId))
    .where(eq(wishlistItems.userId, session.user.id))
    .orderBy(desc(wishlistItems.createdAt));

  return (
    <div>
      <PageHeader title="Wishlist" description="Produk yang Anda simpan untuk nanti." />
      {rows.length === 0 ? (
        <Card>
          <p className="text-sm text-muted">
            Wishlist masih kosong.{" "}
            <Link href="/shop" className="text-gold hover:underline">
              Jelajahi katalog
            </Link>
            .
          </p>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {rows.map((r) => (
            <Card key={r.id} className="flex items-center justify-between">
              <span className="text-sm text-fg">{r.productName}</span>
              <span className="text-sm font-medium text-gold">{formatIDR(r.priceCents)}</span>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
