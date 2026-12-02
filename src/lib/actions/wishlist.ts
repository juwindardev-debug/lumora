"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { removeWishlist, toggleWishlist } from "@/lib/services/wishlist";
import type { ActionResult } from "./types";

export async function toggleWishlistAction(productId: string): Promise<ActionResult> {
  const session = await requireUser();
  const nowOn = await toggleWishlist(session.user.id, productId);
  revalidatePath("/account/wishlist");
  return { success: nowOn ? "Ditambahkan ke wishlist." : "Dihapus dari wishlist." };
}

export async function removeWishlistAction(productId: string): Promise<ActionResult> {
  const session = await requireUser();
  await removeWishlist(session.user.id, productId);
  revalidatePath("/account/wishlist");
  return { success: "Dihapus dari wishlist." };
}
