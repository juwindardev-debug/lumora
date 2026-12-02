"use server";

import { revalidatePath } from "next/cache";
import { requireActiveVendor } from "@/lib/auth/session";
import { updateVendorSubOrderStatus, StatusError } from "@/lib/services/vendor-orders";
import { isSubOrderStatus } from "@/lib/domain/vendor-orders";
import { logAudit } from "@/lib/services/audit";
import type { ActionResult } from "./types";

export async function updateSubOrderStatusAction(
  subOrderId: string,
  to: string,
): Promise<ActionResult> {
  const { vendor, session } = await requireActiveVendor();
  if (!isSubOrderStatus(to)) return { error: "Status tidak valid." };

  try {
    await updateVendorSubOrderStatus(vendor.id, subOrderId, to);
  } catch (e) {
    if (e instanceof StatusError) return { error: e.message };
    throw e;
  }

  await logAudit({
    actorId: session.user.id,
    action: `suborder.${to}`,
    entityType: "sub_order",
    entityId: subOrderId,
    metadata: { vendorId: vendor.id },
  });

  revalidatePath("/vendor/orders");
  revalidatePath(`/vendor/orders/${subOrderId}`);
  revalidatePath("/vendor");
  revalidatePath("/vendor/payouts");
  return { success: "Status diperbarui." };
}
