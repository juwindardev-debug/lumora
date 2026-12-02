"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { addToCart, removeFromCart, setCartQuantity } from "@/lib/services/cart";
import type { ActionResult } from "./types";

export async function addToCartAction(productId: string, qty = 1): Promise<ActionResult> {
  const session = await requireUser();
  try {
    await addToCart(session.user.id, productId, qty);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Gagal menambah ke keranjang." };
  }
  revalidatePath("/cart");
  return { success: "Ditambahkan ke keranjang." };
}

export async function setCartQtyAction(productId: string, qty: number): Promise<ActionResult> {
  const session = await requireUser();
  await setCartQuantity(session.user.id, productId, qty);
  revalidatePath("/cart");
  return { success: "Keranjang diperbarui." };
}

export async function removeFromCartAction(productId: string): Promise<ActionResult> {
  const session = await requireUser();
  await removeFromCart(session.user.id, productId);
  revalidatePath("/cart");
  return { success: "Item dihapus." };
}
