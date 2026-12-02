import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { AuthCard } from "@/components/auth/auth-card";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  const t = await getTranslations("auth");
  return (
    <AuthCard
      title={t("loginTitle")}
      subtitle={t("loginSubtitle")}
      footer={
        <span>
          {t("noAccount")}{" "}
          <Link href="/register" className="text-gold hover:underline">
            {t("register")}
          </Link>
        </span>
      }
    >
      <LoginForm />
    </AuthCard>
  );
}
