"use client";

import { useActionState, useState } from "react";
import { placeOrderAction } from "@/lib/actions/checkout";
import type { ActionResult } from "@/lib/actions/types";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";
import { cn } from "@/lib/utils";

/**
 * Checkout form — lightweight (no RHF) to keep this route's JS small; the
 * server action validates with the same zod schema, so validation is enforced
 * server-side. Payment method is a small controlled toggle.
 */
export function CheckoutForm({
  defaults,
}: {
  defaults: { recipient: string; phone: string; line1: string; city: string; postalCode: string };
}) {
  const [state, formAction] = useActionState<ActionResult, FormData>(placeOrderAction, undefined);
  const [payment, setPayment] = useState<"qris" | "card">("qris");

  return (
    <form action={formAction} className="space-y-5">
      <FormMessage error={state?.error} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nama penerima" htmlFor="recipient">
          <Input id="recipient" name="recipient" defaultValue={defaults.recipient} required />
        </Field>
        <Field label="Telepon" htmlFor="phone">
          <Input id="phone" name="phone" inputMode="tel" defaultValue={defaults.phone} required />
        </Field>
      </div>
      <Field label="Alamat lengkap" htmlFor="line1">
        <Input id="line1" name="line1" defaultValue={defaults.line1} required />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Kota" htmlFor="city">
          <Input id="city" name="city" defaultValue={defaults.city} required />
        </Field>
        <Field label="Kode pos" htmlFor="postalCode">
          <Input id="postalCode" name="postalCode" inputMode="numeric" defaultValue={defaults.postalCode} />
        </Field>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-medium text-fg">Metode pembayaran</h3>
        <div className="grid gap-2 sm:grid-cols-2">
          {[
            { value: "qris", label: "QRIS", hint: "Pindai QR (mock)" },
            { value: "card", label: "Kartu", hint: "Kartu kredit/debit (mock)" },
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

      <SubmitButton className="w-full" pendingText="Memproses pembayaran…">
        Bayar & Buat Pesanan
      </SubmitButton>
    </form>
  );
}
