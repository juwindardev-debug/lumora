import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { AuthCard } from "@/components/auth/auth-card";
import { RegisterForm } from "./register-form";

export const metadata = { title: "Register" };

export default async function RegisterPage() {
  const t = await getTranslations("auth");
  return (
    <AuthCard
      title={t("registerTitle")}
      subtitle={t("registerSubtitle")}
      footer={
        <span>
          {t("haveAccount")}{" "}
          <Link href="/login" className="text-gold hover:underline">
            {t("login")}
          </Link>
        </span>
      }
    >
      <RegisterForm />
    </AuthCard>
  );
}
