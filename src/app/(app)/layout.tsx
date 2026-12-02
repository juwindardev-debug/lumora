import { getTranslations } from "next-intl/server";
import { requireUser } from "@/lib/auth/session";
import { type Role } from "@/lib/auth/permissions";
import { AppShell, type NavItem } from "@/components/app/app-shell";

async function navFor(role: Role): Promise<NavItem[]> {
  const t = await getTranslations("navApp");
  switch (role) {
    case "admin":
      return [
        { href: "/admin", label: t("dashboard") },
        { href: "/admin/vendors", label: t("vendors") },
        { href: "/admin/orders", label: t("monitorOrders") },
        { href: "/admin/categories", label: t("categories") },
      ];
    case "vendor":
      return [
        { href: "/vendor", label: t("dashboard") },
        { href: "/vendor/products", label: t("products") },
        { href: "/vendor/orders", label: t("orders") },
        { href: "/vendor/payouts", label: t("payouts") },
      ];
    default:
      return [
        { href: "/account/orders", label: t("myOrders") },
        { href: "/account/wishlist", label: t("wishlist") },
        { href: "/sell", label: t("startSelling") },
      ];
  }
}

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireUser();
  const role = session.user.role as Role;
  const nav = await navFor(role);
  const t = await getTranslations("navApp");

  return (
    <AppShell
      user={{
        name: session.user.name ?? "Pengguna",
        email: session.user.email ?? "",
        role,
      }}
      nav={nav}
      viewStoreLabel={t("viewStore")}
    >
      {children}
    </AppShell>
  );
}
