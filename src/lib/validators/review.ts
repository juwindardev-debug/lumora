import { z } from "zod";

export const reviewSchema = z.object({
  productId: z.string().uuid("Produk tidak valid."),
  rating: z.coerce
    .number({ message: "Rating wajib." })
    .int("Rating harus bilangan bulat.")
    .min(1, "Rating minimal 1.")
    .max(5, "Rating maksimal 5."),
  body: z.string().trim().max(1000, "Ulasan terlalu panjang.").optional().or(z.literal("")),
});

export type ReviewInput = z.infer<typeof reviewSchema>;
