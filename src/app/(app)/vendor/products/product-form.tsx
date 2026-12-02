"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useActionState } from "react";
import { toast } from "sonner";
import { productFormSchema, type ProductFormInput } from "@/lib/validators/product";
import type { ActionResult } from "@/lib/actions/types";
import { Field } from "@/components/ui/field";
import { Input, Textarea, Select } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";

type Action = (prev: ActionResult, formData: FormData) => Promise<ActionResult>;

/**
 * Product create/edit form. Uses react-hook-form + zod for instant client-side
 * validation; on valid submit it delegates to a server action (useActionState)
 * that re-validates server-side and enforces vendor ownership.
 */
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
  const [state, formAction] = useActionState<ActionResult, FormData>(action, undefined);
  const {
    register,
    formState: { errors },
  } = useForm<ProductFormInput>({
    resolver: zodResolver(productFormSchema),
    defaultValues: defaults ?? { name: "", description: "", priceRupiah: 0, stock: 0, categoryId: "", imageUrl: "" },
  });

  // Surface server-side errors via toast too.
  if (state?.error) toast.error(state.error, { id: "product-form-error" });

  return (
    <form action={formAction} className="space-y-4">
      <FormMessage error={state?.error} />
      <Field label="Nama produk" htmlFor="name" error={errors.name?.message}>
        <Input id="name" {...register("name")} placeholder="mis. Kalung Bulan Emas" aria-invalid={!!errors.name} />
      </Field>
      <Field label="Deskripsi" htmlFor="description" error={errors.description?.message}>
        <Textarea id="description" {...register("description")} placeholder="Deskripsi singkat produk…" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Harga (Rp)" htmlFor="priceRupiah" error={errors.priceRupiah?.message}>
          <Input
            id="priceRupiah"
            type="number"
            inputMode="numeric"
            {...register("priceRupiah", { valueAsNumber: true })}
            placeholder="485000"
            aria-invalid={!!errors.priceRupiah}
          />
        </Field>
        <Field label="Stok" htmlFor="stock" error={errors.stock?.message}>
          <Input
            id="stock"
            type="number"
            inputMode="numeric"
            {...register("stock", { valueAsNumber: true })}
            placeholder="14"
            aria-invalid={!!errors.stock}
          />
        </Field>
      </div>
      <Field label="Kategori" htmlFor="categoryId" error={errors.categoryId?.message}>
        <Select id="categoryId" {...register("categoryId")}>
          <option value="">Tanpa kategori</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="URL gambar" htmlFor="imageUrl" error={errors.imageUrl?.message} hint="Opsional. Tempel tautan gambar (https://…).">
        <Input id="imageUrl" {...register("imageUrl")} placeholder="https://…" aria-invalid={!!errors.imageUrl} />
      </Field>
      <div className="flex justify-end gap-2 pt-2">
        <SubmitButton pendingText="Menyimpan…">{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
