import { z } from "zod";

/**
 * Product form validation.
 *
 * Two schemas because the client (react-hook-form, numeric inputs via
 * valueAsNumber) and the server (FormData strings) see different input types:
 *  - productFormSchema   : numbers in  -> used by the client form (RHF resolver)
 *  - productSubmitSchema : strings in  -> used by the server action (coerces)
 * Both produce the same validated shape consumed by toProductValues().
 */
const common = {
  name: z
    .string()
    .trim()
    .min(2, "Nama produk minimal 2 karakter.")
    .max(120, "Nama produk terlalu panjang."),
  description: z.string().trim().max(2000, "Deskripsi terlalu panjang.").optional(),
  categoryId: z.string().uuid("Kategori tidak valid.").optional().or(z.literal("")),
  imageUrl: z.string().url("URL gambar tidak valid.").optional().or(z.literal("")),
};

const price = z
  .number({ message: "Harga harus berupa angka." })
  .int("Harga harus bilangan bulat.")
  .min(0, "Harga tidak boleh negatif.")
  .max(1_000_000_000, "Harga terlalu besar.");

const stock = z
  .number({ message: "Stok harus berupa angka." })
  .int("Stok harus bilangan bulat.")
  .min(0, "Stok tidak boleh negatif.")
  .max(1_000_000, "Stok terlalu besar.");

/** Client-side schema (numbers). */
export const productFormSchema = z.object({
  ...common,
  priceRupiah: price,
  stock,
});

/** Server-side schema (coerces FormData strings to numbers). */
export const productSubmitSchema = z.object({
  ...common,
  priceRupiah: z.coerce.number({ message: "Harga harus berupa angka." }).int("Harga harus bilangan bulat.").min(0, "Harga tidak boleh negatif.").max(1_000_000_000, "Harga terlalu besar."),
  stock: z.coerce.number({ message: "Stok harus berupa angka." }).int("Stok harus bilangan bulat.").min(0, "Stok tidak boleh negatif.").max(1_000_000, "Stok terlalu besar."),
});

export type ProductFormInput = z.infer<typeof productFormSchema>;
export type ProductSubmitInput = z.infer<typeof productSubmitSchema>;

/** Convert a validated input into DB-ready values (rupiah -> cents). */
export function toProductValues(input: ProductFormInput | ProductSubmitInput) {
  return {
    name: input.name,
    description: input.description?.trim() ? input.description.trim() : null,
    priceCents: Math.round(input.priceRupiah) * 100,
    stock: input.stock,
    categoryId: input.categoryId ? input.categoryId : null,
    imageUrl: input.imageUrl ? input.imageUrl : null,
  };
}
