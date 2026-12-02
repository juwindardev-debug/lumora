import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import { LoginForm } from "./login-form";

export const metadata = { title: "Masuk" };

export default function LoginPage() {
  return (
    <AuthCard
      title="Masuk ke Lumora"
      subtitle="Belanja kurasi terbaik, atau kelola toko Anda."
      footer={
        <span>
          Belum punya akun?{" "}
          <Link href="/register" className="text-gold hover:underline">
            Daftar
          </Link>
        </span>
      }
    >
      <LoginForm />
    </AuthCard>
  );
}
