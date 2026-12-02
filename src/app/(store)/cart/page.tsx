import Link from "next/link";
import { redirect } from "next/navigation";
import { StoreHeader, StoreFooter } from "@/components/store/store-header";
import { getSession } from "@/lib/auth/session";
import { getCart } from "@/lib/services/cart";
import { formatIDR } from "@/lib/domain/money";
import { Badge } from "@/components/ui/badge";
import { QtyControl } from "./qty-control";

export const metadata = { title: "Keranjang" };

export default async function CartPage() {
  const session = await getSession();
  if (!session?.user) redirect("/login?callbackUrl=/cart");

  const cart = await getCart(session.user.id);

  return (
    <>
      <StoreHeader />
      <main className="mx-auto max-w-[1100px] px-4 py-8 md:px-6">
        <h1 className="mb-6 font-display text-3xl font-semibold tracking-tight text-fg">Keranjang</h1>

        {cart.lines.length === 0 ? (
          <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-12 text-center">
            <p className="text-muted">Keranjang Anda masih kosong.</p>
            <Link href="/shop" className="mt-3 inline-block text-sm text-gold hover:underline">
              Mulai belanja
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
            <div className="space-y-6">
              {cart.groups.map((g) => (
                <div key={g.vendorId} className="rounded-[var(--radius-lg)] border border-border bg-surface">
                  <div className="flex items-center justify-between border-b border-border px-4 py-3">
                    <Link href={`/store/${g.vendorSlug}`} className="text-sm font-medium text-fg hover:text-gold">
                      {g.vendorName}
                    </Link>
                    {g.allAvailable ? (
                      <Badge tone="success">Tersedia</Badge>
                    ) : (
                      <Badge tone="danger">Sebagian tak tersedia</Badge>
                    )}
                  </div>
                  <ul className="divide-y divide-border/60">
                    {g.items.map((l) => (
                      <li key={l.cartItemId} className="flex items-center gap-4 px-4 py-3">
                        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-[var(--radius-sm)] bg-surface-2">
                          {l.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={l.imageUrl} alt={l.name} className="h-full w-full object-cover" />
                          ) : null}
                        </div>
                        <div className="min-w-0 flex-1">
                          <Link href={`/product/${l.slug}`} className="line-clamp-1 text-sm font-medium text-fg hover:text-gold">
                            {l.name}
                          </Link>
                          <div className="mt-0.5 text-sm text-gold tabular-nums">{formatIDR(l.priceCents)}</div>
                          {!l.available ? (
                            <p className="mt-0.5 text-xs text-danger">
                              {!l.isActive || l.vendorStatus !== "active"
                                ? "Produk tidak tersedia"
                                : `Stok tersisa ${l.stock}`}
                            </p>
                          ) : null}
                        </div>
                        <QtyControl productId={l.productId} quantity={l.quantity} max={l.stock} />
                        <div className="hidden w-24 text-right text-sm font-medium text-fg tabular-nums sm:block">
                          {formatIDR(l.lineTotalCents)}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <aside className="h-fit rounded-[var(--radius-lg)] border border-border bg-surface p-5">
              <h2 className="font-display text-lg font-semibold text-fg">Ringkasan</h2>
              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted">Subtotal ({cart.itemCount} item)</dt>
                  <dd className="tabular-nums text-fg">{formatIDR(cart.subtotalCents)}</dd>
                </div>
                <div className="flex justify-between border-t border-border pt-2 font-medium">
                  <dt className="text-fg">Total</dt>
                  <dd className="tabular-nums text-gold">{formatIDR(cart.subtotalCents)}</dd>
                </div>
              </dl>
              <Link
                href="/checkout"
                aria-disabled={!cart.allAvailable}
                className={`mt-5 block rounded-full px-6 py-3 text-center text-sm font-medium ${
                  cart.allAvailable
                    ? "bg-gold text-gold-foreground hover:opacity-90"
                    : "pointer-events-none bg-gold/40 text-gold-foreground/60"
                }`}
              >
                Lanjut ke Checkout
              </Link>
              {!cart.allAvailable ? (
                <p className="mt-2 text-center text-xs text-danger">
                  Perbaiki item yang tidak tersedia sebelum checkout.
                </p>
              ) : null}
              <p className="mt-3 text-center text-xs text-muted">
                Pesanan otomatis dipecah menjadi sub-pesanan per vendor.
              </p>
            </aside>
          </div>
        )}
      </main>
      <StoreFooter />
    </>
  );
}
