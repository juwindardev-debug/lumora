import Link from "next/link";
import { redirect } from "next/navigation";
import { StoreHeader, StoreFooter } from "@/components/store/store-header";
import { getSession } from "@/lib/auth/session";
import { getCart } from "@/lib/services/cart";
import { formatIDR, lineCommissionCents } from "@/lib/domain/money";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckoutForm } from "./checkout-form";

export const metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const session = await getSession();
  if (!session?.user) redirect("/login?callbackUrl=/checkout");

  const cart = await getCart(session.user.id);
  if (cart.lines.length === 0) redirect("/cart");
  if (!cart.allAvailable) redirect("/cart");

  return (
    <>
      <StoreHeader />
      <main className="mx-auto max-w-[1100px] px-4 py-8 md:px-6">
        <h1 className="mb-6 font-display text-3xl font-semibold tracking-tight text-fg">Checkout</h1>

        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          <Card>
            <h2 className="mb-4 font-display text-lg font-semibold text-fg">Alamat & Pembayaran</h2>
            <CheckoutForm defaults={{ recipient: "", phone: "", line1: "", city: "", postalCode: "" }} />
          </Card>

          <aside className="h-fit space-y-4">
            <Card>
              <h2 className="font-display text-lg font-semibold text-fg">Pesanan Anda</h2>
              <div className="mt-4 space-y-4">
                {cart.groups.map((g) => {
                  const commission = g.items.reduce(
                    (s, l) => s + lineCommissionCents(l.lineTotalCents, l.commissionBps),
                    0,
                  );
                  return (
                    <div key={g.vendorId}>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-fg">{g.vendorName}</span>
                        <Badge tone="gold">1 sub-pesanan</Badge>
                      </div>
                      <ul className="mt-1.5 space-y-1 text-sm text-muted">
                        {g.items.map((l) => (
                          <li key={l.cartItemId} className="flex justify-between">
                            <span className="truncate pr-2">
                              {l.name} × {l.quantity}
                            </span>
                            <span className="tabular-nums">{formatIDR(l.lineTotalCents)}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-1 flex justify-between text-xs text-muted">
                        <span>Komisi platform</span>
                        <span className="tabular-nums">{formatIDR(commission)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 flex justify-between border-t border-border pt-3 text-base font-medium">
                <span className="text-fg">Total</span>
                <span className="tabular-nums text-gold">{formatIDR(cart.subtotalCents)}</span>
              </div>
            </Card>
            <p className="px-2 text-xs text-muted">
              {cart.groups.length} vendor → {cart.groups.length} sub-pesanan. Setiap vendor menerima payout
              bersih setelah komisi.{" "}
              <Link href="/cart" className="text-gold hover:underline">
                Ubah keranjang
              </Link>
            </p>
          </aside>
        </div>
      </main>
      <StoreFooter />
    </>
  );
}
