"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { approveVendorAction, suspendVendorAction } from "@/lib/actions/vendor";
import { Button } from "@/components/ui/button";

export function VendorActions({ vendorId, status }: { vendorId: string; status: string }) {
  const t = useTranslations("adminApp");
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const run = (fn: () => Promise<unknown>) =>
    startTransition(async () => {
      await fn();
      router.refresh();
    });

  return (
    <div className="flex items-center gap-2">
      {status !== "active" ? (
        <Button size="sm" disabled={pending} onClick={() => run(() => approveVendorAction(vendorId))}>
          {t("approve")}
        </Button>
      ) : null}
      {status !== "suspended" ? (
        <Button size="sm" variant="danger" disabled={pending} onClick={() => run(() => suspendVendorAction(vendorId))}>
          {t("suspend")}
        </Button>
      ) : null}
    </div>
  );
}
