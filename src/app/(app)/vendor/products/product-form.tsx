"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { productFormSchema, type ProductFormInput } from "@/lib/validators/product";
import type { ActionResult } from "@/lib/actions/types";
import { Field } from "@/components/ui/field";
import { Input, Textarea, Select } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";

type Action = (prev: ActionResult, formData: FormData) => Promise<ActionResult>;

export function ProductForm({
  action,
  categories,
  defaults,
  submitLabel,
}: {
  action: Action;
  categories: { id: string; name: string }[];
  defaults?: {
    name: string;
    description: string;
    priceRupiah: number;
    stock: number;
    categoryId: string;
    imageUrl: string;
  };
  submitLabel: string;
}) {
  const t = useTranslations("vendorApp");
  const [state, formAction] = useActionState<ActionResult, FormData>(action, undefined);
  const {
    register,
    formState: { errors },
  } = useForm<ProductFormInput>({
    resolver: zodResolver(productFormSchema),
    defaultValues: defaults ?? { name: "", description: "", priceRupiah: 0, stock: 0, categoryId: "", imageUrl: "" },
  });

  if (state?.error) toast.error(state.error, { id: "product-form-error" });

  return (
    <form action={formAction} className="space-y-4">
      <FormMessage error={state?.error} />
      <Field label={t("formName")} htmlFor="name" error={errors.name?.message}>
        <Input id="name" {...register("name")} aria-invalid={!!errors.name} />
      </Field>
      <Field label={t("formDesc")} htmlFor="description" error={errors.description?.message}>
        <Textarea id="description" {...register("description")} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("formPrice")} htmlFor="priceRupiah" error={errors.priceRupiah?.message}>
          <Input id="priceRupiah" type="number" inputMode="numeric" {...register("priceRupiah", { valueAsNumber: true })} placeholder="485000" aria-invalid={!!errors.priceRupiah} />
        </Field>
        <Field label={t("formStock")} htmlFor="stock" error={errors.stock?.message}>
          <Input id="stock" type="number" inputMode="numeric" {...register("stock", { valueAsNumber: true })} placeholder="14" aria-invalid={!!errors.stock} />
        </Field>
      </div>
      <Field label={t("formCategory")} htmlFor="categoryId" error={errors.categoryId?.message}>
        <Select id="categoryId" {...register("categoryId")}>
          <option value="">{t("formNoCategory")}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={t("formImage")} htmlFor="imageUrl" error={errors.imageUrl?.message} hint={t("formImageHint")}>
        <Input id="imageUrl" {...register("imageUrl")} placeholder="https://…" aria-invalid={!!errors.imageUrl} />
      </Field>
      <div className="flex justify-end gap-2 pt-2">
        <SubmitButton pendingText={t("formSaving")}>{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
