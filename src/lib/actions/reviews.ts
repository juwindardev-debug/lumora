"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { reviewSchema } from "@/lib/validators/review";
import { createReview, ReviewError } from "@/lib/services/reviews";
import { logAudit } from "@/lib/services/audit";
import type { ActionResult } from "./types";

export async function createReviewAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const session = await requireUser();
  const parsed = reviewSchema.safeParse({
    productId: formData.get("productId"),
    rating: formData.get("rating"),
    body: formData.get("body") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Input tidak valid." };

  try {
    await createReview(
      session.user.id,
      parsed.data.productId,
      parsed.data.rating,
      parsed.data.body ? parsed.data.body : null,
    );
  } catch (e) {
    if (e instanceof ReviewError) return { error: e.message };
    throw e;
  }

  await logAudit({
    actorId: session.user.id,
    action: "review.created",
    entityType: "product",
    entityId: parsed.data.productId,
    metadata: { rating: parsed.data.rating },
  });

  revalidatePath("/account/orders");
  revalidatePath(`/product`);
  return { success: "Ulasan terkirim. Terima kasih!" };
}
