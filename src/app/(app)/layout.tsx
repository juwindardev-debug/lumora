import { requireUser } from "@/lib/auth/session";
import { type Role } from "@/lib/auth/permissions";
import { AppShell, type NavItem } from "@/components/app/app-shell";

const NAV_BY_ROLE: Record<Role, NavItem[]> = {
  admin: [
    { href: "/admin", label: "Dashboard" },
    { href: "/admin/vendors", label: "Vendor" },
    { href: "/admin/orders", label: "Pesanan" },
    { href: "/admin/categories", label: "Kategori" },
  ],
  vendor: [
    { href: "/vendor", label: "Dashboard" },
    { href: "/vendor/products", label: "Produk" },
    { href: "/vendor/orders", label: "Pesanan" },
    { href: "/vendor/payouts", label: "Pendapatan" },
  ],
  customer: [
    { href: "/account/orders", label: "Pesanan Saya" },
    { href: "/account/wishlist", label: "Wishlist" },
    { href: "/sell", label: "Mulai Berjualan" },
  ],
};

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireUser();
  const role = session.user.role as Role;
  const nav = NAV_BY_ROLE[role] ?? NAV_BY_ROLE.customer;

  return (
    <AppShell
      user={{
        name: session.user.name ?? "Pengguna",
        email: session.user.email ?? "",
        role,
      }}
      nav={nav}
    >
      {children}
    </AppShell>
  );
}
