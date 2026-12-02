"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { checkoutSchema } from "@/lib/validators/checkout";
import { placeOrder, CheckoutError } from "@/lib/services/checkout";
import { logAudit } from "@/lib/services/audit";
import type { ActionResult } from "./types";

export async function placeOrderAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const session = await requireUser("/checkout");

  const parsed = checkoutSchema.safeParse({
    recipient: formData.get("recipient"),
    phone: formData.get("phone"),
    line1: formData.get("line1"),
    city: formData.get("city"),
    postalCode: formData.get("postalCode") ?? "",
    paymentMethod: formData.get("paymentMethod"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Input tidak valid." };

  let orderId: string;
  try {
    const result = await placeOrder(
      session.user.id,
      {
        recipient: parsed.data.recipient,
        phone: parsed.data.phone,
        line1: parsed.data.line1,
        city: parsed.data.city,
        postalCode: parsed.data.postalCode || null,
      },
      parsed.data.paymentMethod,
    );
    orderId = result.orderId;

    await logAudit({
      actorId: session.user.id,
      action: "order.placed",
      entityType: "order",
      entityId: result.orderId,
      metadata: { number: result.orderNumber, subOrders: result.subOrderCount, subtotal: result.subtotalCents },
    });
  } catch (e) {
    if (e instanceof CheckoutError) return { error: e.message };
    throw e;
  }

  revalidatePath("/account/orders");
  redirect(`/account/orders/${orderId}?placed=1`);
}
