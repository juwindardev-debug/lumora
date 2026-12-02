import { z } from "zod";

/** Turn a store name into a URL-safe slug (lowercase, hyphenated). */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export const vendorApplySchema = z.object({
  name: z.string().trim().min(2, "Nama toko minimal 2 karakter.").max(80, "Nama toko terlalu panjang."),
  description: z
    .string()
    .trim()
    .min(10, "Deskripsi minimal 10 karakter.")
    .max(600, "Deskripsi terlalu panjang."),
});

export type VendorApplyInput = z.infer<typeof vendorApplySchema>;
