"use client";

import { useActionState } from "react";
import { registerAction } from "@/lib/actions/auth";
import type { ActionResult } from "@/lib/actions/types";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";

export function RegisterForm() {
  const [state, formAction] = useActionState<ActionResult, FormData>(registerAction, undefined);
  return (
    <form action={formAction} className="space-y-4">
      <FormMessage error={state?.error} success={state?.success} />
      <Field label="Nama" htmlFor="name">
        <Input id="name" name="name" autoComplete="name" required placeholder="Nama lengkap" />
      </Field>
      <Field label="Email" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required placeholder="nama@email.test" />
      </Field>
      <Field label="Password" htmlFor="password" hint="Minimal 8 karakter.">
        <Input id="password" name="password" type="password" autoComplete="new-password" required placeholder="••••••••" />
      </Field>
      <SubmitButton className="w-full" pendingText="Mendaftar…">
        Buat akun
      </SubmitButton>
    </form>
  );
}
