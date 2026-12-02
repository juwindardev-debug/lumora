"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { updateSubOrderStatusAction } from "@/lib/actions/vendor-orders";
import { nextStatuses, SUB_ORDER_STATUS_LABELS, type SubOrderStatus } from "@/lib/domain/vendor-orders";
import { Button } from "@/components/ui/button";

const VARIANT: Record<SubOrderStatus, "primary" | "secondary" | "danger"> = {
  shipped: "secondary",
  completed: "primary",
  cancelled: "danger",
  paid: "secondary",
};

export function StatusActions({ subOrderId, status }: { subOrderId: string; status: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const options = nextStatuses(status as SubOrderStatus);

  if (options.length === 0) {
    return <span className="text-xs text-muted">Tidak ada aksi</span>;
  }

  const run = (to: SubOrderStatus) =>
    startTransition(async () => {
      const res = await updateSubOrderStatusAction(subOrderId, to);
      if (res?.error) toast.error(res.error);
      else toast.success(res?.success ?? "Diperbarui");
      router.refresh();
    });

  return (
    <div className="flex flex-wrap items-center gap-2">
      {options.map((to) => (
        <Button key={to} size="sm" variant={VARIANT[to]} disabled={pending} onClick={() => run(to)}>
          {to === "shipped" ? "Kirim" : to === "completed" ? "Selesaikan" : "Batalkan"}
        </Button>
      ))}
      <span className="sr-only">Status berikutnya: {options.map((o) => SUB_ORDER_STATUS_LABELS[o]).join(", ")}</span>
    </div>
  );
}
