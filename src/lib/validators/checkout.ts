import { z } from "zod";

export const checkoutSchema = z.object({
  recipient: z.string().trim().min(2, "Nama penerima minimal 2 karakter.").max(80),
  phone: z
    .string()
    .trim()
    .min(6, "Nomor telepon tidak valid.")
    .max(20, "Nomor telepon terlalu panjang.")
    .regex(/^[0-9+\-\s]+$/, "Nomor telepon hanya boleh angka."),
  line1: z.string().trim().min(5, "Alamat minimal 5 karakter.").max(200),
  city: z.string().trim().min(2, "Kota minimal 2 karakter.").max(80),
  postalCode: z.string().trim().max(10, "Kode pos terlalu panjang.").optional().or(z.literal("")),
  paymentMethod: z.enum(["qris", "card"], { message: "Pilih metode pembayaran." }),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
