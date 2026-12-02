/**
 * Cart service (server-only). One active cart per user, stored in cart_items.
 * Quantities are clamped to available stock and product/vendor availability.
 */
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { cartItems, products, vendors } from "@/lib/db/schema";

export interface CartLine {
  cartItemId: string;
  productId: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  priceCents: number;
  quantity: number;
  stock: number;
  isActive: boolean;
  vendorId: string;
  vendorName: string;
  vendorSlug: string;
  vendorStatus: string;
  commissionBps: number;
  lineTotalCents: number;
  available: boolean;
}

export interface CartGroup {
  vendorId: string;
  vendorName: string;
  vendorSlug: string;
  items: CartLine[];
  subtotalCents: number;
  allAvailable: boolean;
}

export interface CartView {
  lines: CartLine[];
  groups: CartGroup[];
  subtotalCents: number;
  itemCount: number;
  allAvailable: boolean;
}

export async function getCartLines(userId: string): Promise<CartLine[]> {
  const rows = await db
    .select({
      cartItemId: cartItems.id,
      productId: products.id,
      name: products.name,
      slug: products.slug,
      imageUrl: products.imageUrl,
      priceCents: products.priceCents,
      quantity: cartItems.quantity,
      stock: products.stock,
      isActive: products.isActive,
      vendorId: vendors.id,
      vendorName: vendors.name,
      vendorSlug: vendors.slug,
      vendorStatus: vendors.status,
      commissionBps: vendors.commissionBps,
    })
    .from(cartItems)
    .innerJoin(products, eq(products.id, cartItems.productId))
    .innerJoin(vendors, eq(vendors.id, products.vendorId))
    .where(eq(cartItems.userId, userId))
    .orderBy(cartItems.createdAt);

  return rows.map((r) => ({
    ...r,
    lineTotalCents: r.priceCents * r.quantity,
    available: r.isActive && r.vendorStatus === "active" && r.stock >= r.quantity,
  }));
}

export function groupCart(lines: CartLine[]): CartView {
  const byVendor = new Map<string, CartGroup>();
  for (const l of lines) {
    let g = byVendor.get(l.vendorId);
    if (!g) {
      g = {
        vendorId: l.vendorId,
        vendorName: l.vendorName,
        vendorSlug: l.vendorSlug,
        items: [],
        subtotalCents: 0,
        allAvailable: true,
      };
      byVendor.set(l.vendorId, g);
    }
    g.items.push(l);
    g.subtotalCents += l.lineTotalCents;
    g.allAvailable = g.allAvailable && l.available;
  }
  const groups = [...byVendor.values()];
  return {
    lines,
    groups,
    subtotalCents: groups.reduce((s, g) => s + g.subtotalCents, 0),
    itemCount: lines.reduce((s, l) => s + l.quantity, 0),
    allAvailable: lines.every((l) => l.available),
  };
}

export async function getCart(userId: string): Promise<CartView> {
  return groupCart(await getCartLines(userId));
}

export async function cartCount(userId: string): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`coalesce(sum(${cartItems.quantity}),0)::int` })
    .from(cartItems)
    .where(eq(cartItems.userId, userId));
  return row?.n ?? 0;
}

/** Add a product (or increment). Clamped to product stock; rejects inactive/unavailable. */
export async function addToCart(userId: string, productId: string, qty: number): Promise<void> {
  const add = Math.max(1, Math.floor(qty));
  const [prod] = await db
    .select({ stock: products.stock, isActive: products.isActive, vendorStatus: vendors.status })
    .from(products)
    .innerJoin(vendors, eq(vendors.id, products.vendorId))
    .where(eq(products.id, productId))
    .limit(1);
  if (!prod || !prod.isActive || prod.vendorStatus !== "active") {
    throw new Error("Produk tidak tersedia.");
  }
  if (prod.stock <= 0) throw new Error("Stok habis.");

  const [existing] = await db
    .select({ id: cartItems.id, quantity: cartItems.quantity })
    .from(cartItems)
    .where(and(eq(cartItems.userId, userId), eq(cartItems.productId, productId)))
    .limit(1);

  const nextQty = Math.min(prod.stock, (existing?.quantity ?? 0) + add);
  if (existing) {
    await db.update(cartItems).set({ quantity: nextQty, updatedAt: new Date() }).where(eq(cartItems.id, existing.id));
  } else {
    await db.insert(cartItems).values({ userId, productId, quantity: nextQty });
  }
}

/** Set an exact quantity (clamped to stock). qty <= 0 removes the line. */
export async function setCartQuantity(userId: string, productId: string, qty: number): Promise<void> {
  if (qty <= 0) {
    await removeFromCart(userId, productId);
    return;
  }
  const [prod] = await db
    .select({ stock: products.stock })
    .from(products)
    .where(eq(products.id, productId))
    .limit(1);
  const clamped = Math.min(Math.max(1, Math.floor(qty)), prod?.stock ?? 1);
  await db
    .update(cartItems)
    .set({ quantity: clamped, updatedAt: new Date() })
    .where(and(eq(cartItems.userId, userId), eq(cartItems.productId, productId)));
}

export async function removeFromCart(userId: string, productId: string): Promise<void> {
  await db
    .delete(cartItems)
    .where(and(eq(cartItems.userId, userId), eq(cartItems.productId, productId)));
}

export async function clearCart(userId: string): Promise<void> {
  await db.delete(cartItems).where(eq(cartItems.userId, userId));
}
