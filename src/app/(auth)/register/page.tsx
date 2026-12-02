import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import { RegisterForm } from "./register-form";

export const metadata = { title: "Daftar" };

export default function RegisterPage() {
  return (
    <AuthCard
      title="Buat akun Lumora"
      subtitle="Daftar sebagai pembeli. Ingin berjualan? Ajukan toko setelah masuk."
      footer={
        <span>
          Sudah punya akun?{" "}
          <Link href="/login" className="text-gold hover:underline">
            Masuk
          </Link>
        </span>
      }
    >
      <RegisterForm />
    </AuthCard>
  );
}
