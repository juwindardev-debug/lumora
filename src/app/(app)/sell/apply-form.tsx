"use client";

import { useActionState } from "react";
import { applyVendorAction } from "@/lib/actions/vendor";
import type { ActionResult } from "@/lib/actions/types";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";

export function ApplyForm() {
  const [state, formAction] = useActionState<ActionResult, FormData>(applyVendorAction, undefined);
  return (
    <form action={formAction} className="space-y-4">
      <FormMessage error={state?.error} />
      <Field label="Nama toko" htmlFor="name">
        <Input id="name" name="name" required placeholder="mis. Atelier Senja" />
      </Field>
      <Field label="Deskripsi toko" htmlFor="description" hint="Ceritakan produk & keunikan toko Anda (min. 10 karakter).">
        <Textarea id="description" name="description" required placeholder="Kerajinan tangan …" />
      </Field>
      <SubmitButton className="w-full" pendingText="Mengajukan…">
        Ajukan sebagai vendor
      </SubmitButton>
    </form>
  );
}
