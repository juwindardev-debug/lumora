"use client";

import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { placeOrderAction } from "@/lib/actions/checkout";
import type { ActionResult } from "@/lib/actions/types";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";
import { cn } from "@/lib/utils";

export function CheckoutForm({
  defaults,
}: {
  defaults: { recipient: string; phone: string; line1: string; city: string; postalCode: string };
}) {
  const t = useTranslations("checkout");
  const [state, formAction] = useActionState<ActionResult, FormData>(placeOrderAction, undefined);
  const [payment, setPayment] = useState<"qris" | "card">("qris");

  return (
    <form action={formAction} className="space-y-5">
      <FormMessage error={state?.error} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("recipient")} htmlFor="recipient">
          <Input id="recipient" name="recipient" defaultValue={defaults.recipient} required />
        </Field>
        <Field label={t("phone")} htmlFor="phone">
          <Input id="phone" name="phone" inputMode="tel" defaultValue={defaults.phone} required />
        </Field>
      </div>
      <Field label={t("address")} htmlFor="line1">
        <Input id="line1" name="line1" defaultValue={defaults.line1} required />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("city")} htmlFor="city">
          <Input id="city" name="city" defaultValue={defaults.city} required />
        </Field>
        <Field label={t("postal")} htmlFor="postalCode">
          <Input id="postalCode" name="postalCode" inputMode="numeric" defaultValue={defaults.postalCode} />
        </Field>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-medium text-fg">{t("paymentMethod")}</h3>
        <div className="grid gap-2 sm:grid-cols-2">
          {[
            { value: "qris", label: t("qris"), hint: t("qrisHint") },
            { value: "card", label: t("card"), hint: t("cardHint") },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setPayment(opt.value as "qris" | "card")}
              className={cn(
                "rounded-[var(--radius-md)] border px-4 py-3 text-left transition-colors",
                payment === opt.value ? "border-gold/60 bg-gold/10" : "border-border-strong hover:border-gold/40",
              )}
              aria-pressed={payment === opt.value}
            >
              <div className="text-sm font-medium text-fg">{opt.label}</div>
              <div className="text-xs text-muted">{opt.hint}</div>
            </button>
          ))}
        </div>
        <input type="hidden" name="paymentMethod" value={payment} />
      </div>

      <SubmitButton className="w-full" pendingText={t("processing")}>
        {t("pay")}
      </SubmitButton>
    </form>
  );
}
