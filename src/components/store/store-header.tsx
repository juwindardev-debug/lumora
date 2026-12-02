import Link from "next/link";
import { ShoppingBag, User, Store } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { getSession } from "@/lib/auth/session";
import { homeForRole, type Role } from "@/lib/auth/permissions";
import { cartCount } from "@/lib/services/cart";
import { SearchCommand } from "@/components/catalog/search-command";
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { ThemeToggle } from "@/components/theme-toggle";
import { LocaleSwitcher } from "@/components/locale-switcher";

/** Public storefront header (server component — auth-aware + i18n + theme). */
export async function StoreHeader() {
  const t = await getTranslations("nav");
  const session = await getSession();
  const role = session?.user?.role as Role | undefined;
  const accountHref = role ? homeForRole(role) : "/login";
  const count = session?.user ? await cartCount(session.user.id) : 0;

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-bg/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-3 px-4 md:px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-[var(--radius-md)] bg-gold text-sm font-bold text-gold-foreground">
            L
          </span>
          <span className="font-display text-lg font-semibold tracking-tight text-fg">Lumora</span>
        </Link>

        <nav className="ml-2 hidden items-center gap-1 md:flex" aria-label="Store">
          <Link href="/shop" className="rounded-full px-3 py-1.5 text-sm text-muted hover:text-fg">
            {t("catalog")}
          </Link>
          <Link href="/sell" className="rounded-full px-3 py-1.5 text-sm text-muted hover:text-fg">
            {t("sell")}
          </Link>
        </nav>

        <div className="ml-auto hidden w-56 lg:block">
          <SearchCommand />
        </div>

        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          <div className="hidden sm:block">
            <LocaleSwitcher />
          </div>
          <ThemeToggle />
          <Link
            href={accountHref}
            className="inline-flex items-center gap-1.5 rounded-full border border-border-strong px-3 py-1.5 text-sm text-fg hover:bg-surface"
          >
            <User className="h-4 w-4" aria-hidden />
            <span className="hidden sm:inline">{session?.user ? t("account") : t("login")}</span>
          </Link>
          <TooltipProvider delayDuration={200}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Link
                  href="/cart"
                  className="relative inline-flex items-center gap-1.5 rounded-full bg-gold px-3 py-1.5 text-sm font-medium text-gold-foreground hover:opacity-90"
                  aria-label={`${t("cart")}${count > 0 ? `, ${count}` : ""}`}
                >
                  <ShoppingBag className="h-4 w-4" aria-hidden />
                  {count > 0 ? (
                    <span className="absolute -right-1.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
                      {count > 99 ? "99+" : count}
                    </span>
                  ) : null}
                </Link>
              </TooltipTrigger>
              <TooltipContent>{t("cart")}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>
    </header>
  );
}

export async function StoreFooter() {
  const t = await getTranslations("footer");
  return (
    <footer className="mt-20 border-t border-border">
      <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-3 px-4 py-10 text-sm text-muted md:flex-row md:px-6">
        <div className="flex items-center gap-2">
          <Store className="h-4 w-4 text-gold" aria-hidden />
          <span>{t("tagline")}</span>
        </div>
        <span>
          © {new Date().getFullYear()} {t("rights")}
        </span>
      </div>
    </footer>
  );
}
