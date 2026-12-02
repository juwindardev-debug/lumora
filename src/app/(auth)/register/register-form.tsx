"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { registerAction } from "@/lib/actions/auth";
import type { ActionResult } from "@/lib/actions/types";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";

export function RegisterForm() {
  const t = useTranslations("auth");
  const [state, formAction] = useActionState<ActionResult, FormData>(registerAction, undefined);
  return (
    <form action={formAction} className="space-y-4">
      <FormMessage error={state?.error} success={state?.success} />
      <Field label={t("name")} htmlFor="name">
        <Input id="name" name="name" autoComplete="name" required placeholder={t("name")} />
      </Field>
      <Field label={t("email")} htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required placeholder="nama@email.test" />
      </Field>
      <Field label={t("password")} htmlFor="password" hint={t("passwordHint")}>
        <Input id="password" name="password" type="password" autoComplete="new-password" required placeholder="••••••••" />
      </Field>
      <SubmitButton className="w-full" pendingText={`${t("createAccount")}…`}>
        {t("createAccount")}
      </SubmitButton>
    </form>
  );
}
