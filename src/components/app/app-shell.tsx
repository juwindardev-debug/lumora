"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  Package,
  Receipt,
  Wallet,
  Heart,
  Store,
  Users,
  Tags,
  ShoppingBag,
  Menu,
  LogOut,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { logoutAction } from "@/lib/actions/auth";
import { Badge } from "@/components/ui/badge";

export interface NavItem {
  href: string;
  label: string;
}

const ICONS: Record<string, LucideIcon> = {
  "/account/orders": ShoppingBag,
  "/account/wishlist": Heart,
  "/vendor": LayoutDashboard,
  "/vendor/products": Package,
  "/vendor/orders": Receipt,
  "/vendor/payouts": Wallet,
  "/admin": LayoutDashboard,
  "/admin/vendors": Store,
  "/admin/orders": Receipt,
  "/admin/categories": Tags,
};

export interface AppShellProps {
  user: { name: string; email: string; role: string };
  nav: NavItem[];
  viewStoreLabel?: string;
  children: React.ReactNode;
}

export function AppShell({ user, nav, viewStoreLabel = "Lihat toko", children }: AppShellProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isActive = (href: string) =>
    href === "/account" || href === "/vendor" || href === "/admin"
      ? pathname === href
      : pathname === href || pathname.startsWith(`${href}/`);

  const NavLinks = (
    <nav className="space-y-1" aria-label="Navigasi utama">
      {nav.map((item) => {
        const Icon = ICONS[item.href] ?? LayoutDashboard;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            className={cn(
              "flex items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium transition-colors",
              isActive(item.href)
                ? "bg-gold/10 text-gold"
                : "text-muted hover:bg-surface hover:text-fg",
            )}
            aria-current={isActive(item.href) ? "page" : undefined}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-dvh bg-bg">
      <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-bg/90 px-4 backdrop-blur md:px-6">
        <button
          type="button"
          className="grid h-9 w-9 place-items-center rounded-[var(--radius-md)] border border-border-strong md:hidden"
          aria-label="Buka menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <Menu className="h-4 w-4" aria-hidden />
        </button>
        <Link href="/" className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-[var(--radius-md)] bg-gold text-sm font-bold text-gold-foreground">
            L
          </span>
          <span className="font-display font-semibold tracking-tight text-fg">Lumora</span>
        </Link>
        <div className="ml-auto flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <div className="text-sm font-medium leading-tight text-fg">{user.name}</div>
            <div className="text-xs text-muted">{user.email}</div>
          </div>
          <Badge tone="gold">{user.role}</Badge>
          <form action={logoutAction}>
            <button className="inline-flex items-center gap-1.5 rounded-full border border-border-strong px-3 py-1.5 text-sm text-fg hover:bg-surface">
              <LogOut className="h-3.5 w-3.5" aria-hidden />
              Keluar
            </button>
          </form>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[1400px]">
        <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-60 shrink-0 border-r border-border p-4 md:block">
          {NavLinks}
          <div className="mt-6 border-t border-border pt-4">
            <Link
              href="/"
              className="flex items-center gap-2 rounded-[var(--radius-md)] px-3 py-2 text-sm text-muted hover:bg-surface hover:text-fg"
            >
              <Users className="h-4 w-4" aria-hidden /> {viewStoreLabel}
            </Link>
          </div>
        </aside>
        {open ? (
          <div className="fixed inset-0 z-40 md:hidden">
            <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} aria-hidden />
            <div className="absolute left-0 top-0 h-full w-64 border-r border-border bg-bg p-4">
              {NavLinks}
            </div>
          </div>
        ) : null}
        <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}
