"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { updateSubOrderStatusAction } from "@/lib/actions/vendor-orders";
import { nextStatuses, type SubOrderStatus } from "@/lib/domain/vendor-orders";
import { Button } from "@/components/ui/button";

const VARIANT: Record<SubOrderStatus, "primary" | "secondary" | "danger"> = {
  shipped: "secondary",
  completed: "primary",
  cancelled: "danger",
  paid: "secondary",
};

export function StatusActions({ subOrderId, status }: { subOrderId: string; status: string }) {
  const t = useTranslations("vendorApp");
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const options = nextStatuses(status as SubOrderStatus);

  if (options.length === 0) {
    return <span className="text-xs text-muted">{t("noAction")}</span>;
  }

  const run = (to: SubOrderStatus) =>
    startTransition(async () => {
      const res = await updateSubOrderStatusAction(subOrderId, to);
      if (res?.error) toast.error(res.error);
      else toast.success(res?.success ?? "OK");
      router.refresh();
    });

  return (
    <div className="flex flex-wrap items-center gap-2">
      {options.map((to) => (
        <Button key={to} size="sm" variant={VARIANT[to]} disabled={pending} onClick={() => run(to)}>
          {to === "shipped" ? t("ship") : to === "completed" ? t("complete") : t("cancel")}
        </Button>
      ))}
    </div>
  );
}
