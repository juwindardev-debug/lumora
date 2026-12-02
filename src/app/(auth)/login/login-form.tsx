"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { loginAction } from "@/lib/actions/auth";
import type { ActionResult } from "@/lib/actions/types";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";

export function LoginForm() {
  const t = useTranslations("auth");
  const [state, formAction] = useActionState<ActionResult, FormData>(loginAction, undefined);
  return (
    <form action={formAction} className="space-y-4">
      <FormMessage error={state?.error} />
      <Field label={t("email")} htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required placeholder="nama@email.test" />
      </Field>
      <Field label={t("password")} htmlFor="password">
        <Input id="password" name="password" type="password" autoComplete="current-password" required placeholder="••••••••" />
      </Field>
      <SubmitButton className="w-full" pendingText={`${t("login")}…`}>
        {t("login")}
      </SubmitButton>
    </form>
  );
}
