"use client";

import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Globe } from "lucide-react";
import { cn } from "@/lib/utils";

/** Cookie-based language switcher (ID/EN). Sets `locale` and refreshes. */
export function LocaleSwitcher({ compact = false }: { compact?: boolean }) {
  const locale = useLocale();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const setLocale = (next: "id" | "en") => {
    document.cookie = `locale=${next}; path=/; max-age=31536000; samesite=lax`;
    startTransition(() => router.refresh());
  };

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-border-strong p-0.5",
        pending && "opacity-60",
      )}
      aria-label="Language"
    >
      {!compact ? <Globe className="ml-1.5 h-3.5 w-3.5 text-muted" aria-hidden /> : null}
      {(["id", "en"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLocale(l)}
          aria-pressed={locale === l}
          className={cn(
            "rounded-full px-2 py-0.5 text-xs font-medium uppercase transition-colors",
            locale === l ? "bg-gold/15 text-gold" : "text-muted hover:text-fg",
          )}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
