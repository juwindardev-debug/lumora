"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { CategoryWithCount } from "@/lib/services/catalog";
import { CATALOG_SORTS } from "@/lib/domain/catalog";

export function CatalogControls({
  categories,
  current,
}: {
  categories: CategoryWithCount[];
  current: { category: string | null; minPrice: string; maxPrice: string; minRating: string; sort: string };
}) {
  const t = useTranslations("shop");
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [sheetOpen, setSheetOpen] = useState(false);

  const [category, setCategory] = useState(current.category ?? "");
  const [minPrice, setMinPrice] = useState(current.minPrice);
  const [maxPrice, setMaxPrice] = useState(current.maxPrice);
  const [minRating, setMinRating] = useState(current.minRating);

  const SORT_LABELS: Record<string, string> = {
    newest: t("sortNewest"),
    "price-asc": t("sortPriceAsc"),
    "price-desc": t("sortPriceDesc"),
    rating: t("sortRating"),
    name: t("sortName"),
  };

  function apply(overrides: Record<string, string | null>) {
    const sp = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(overrides)) {
      if (v == null || v === "") sp.delete(k);
      else sp.set(k, v);
    }
    sp.delete("page");
    startTransition(() => router.push(`/shop?${sp.toString()}`));
  }

  function resetAll() {
    setCategory("");
    setMinPrice("");
    setMaxPrice("");
    setMinRating("");
    const sp = new URLSearchParams();
    const q = searchParams.get("q");
    if (q) sp.set("q", q);
    startTransition(() => router.push(`/shop?${sp.toString()}`));
    setSheetOpen(false);
  }

  const Filters = (
    <div className="space-y-6">
      <div>
        <h3 className="mb-2 text-sm font-medium text-fg">{t("category")}</h3>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              setCategory("");
              apply({ category: null });
            }}
            className={cn(
              "flex w-full items-center justify-between rounded-[var(--radius-md)] px-2 py-1.5 text-sm",
              !category ? "bg-gold/10 text-gold" : "text-muted hover:text-fg",
            )}
          >
            <span>{t("all")}</span>
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setCategory(c.slug);
                apply({ category: c.slug });
              }}
              className={cn(
                "flex w-full items-center justify-between rounded-[var(--radius-md)] px-2 py-1.5 text-sm",
                category === c.slug ? "bg-gold/10 text-gold" : "text-muted hover:text-fg",
              )}
            >
              <span>{c.name}</span>
              <span className="text-xs opacity-70">{c.productCount}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-medium text-fg">{t("price")}</h3>
        <div className="flex items-center gap-2">
          <Input inputMode="numeric" placeholder={t("min")} value={minPrice} onChange={(e) => setMinPrice(e.target.value.replace(/\D/g, ""))} className="h-9" aria-label={t("min")} />
          <span className="text-muted">–</span>
          <Input inputMode="numeric" placeholder={t("max")} value={maxPrice} onChange={(e) => setMaxPrice(e.target.value.replace(/\D/g, ""))} className="h-9" aria-label={t("max")} />
        </div>
        <Button size="sm" variant="secondary" className="mt-2 w-full" onClick={() => apply({ minPrice: minPrice || null, maxPrice: maxPrice || null })}>
          {t("applyPrice")}
        </Button>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-medium text-fg">{t("minRating")}</h3>
        <div className="flex flex-wrap gap-1.5">
          {["", "3", "4", "5"].map((r) => (
            <button
              key={r || "all"}
              type="button"
              onClick={() => {
                setMinRating(r);
                apply({ minRating: r || null });
              }}
              className={cn(
                "rounded-full border px-3 py-1 text-sm",
                minRating === r ? "border-gold/50 bg-gold/10 text-gold" : "border-border-strong text-muted hover:text-fg",
              )}
            >
              {r ? `${r}★+` : t("allRating")}
            </button>
          ))}
        </div>
      </div>

      <Button size="sm" variant="ghost" className="w-full" onClick={resetAll}>
        {t("reset")}
      </Button>
    </div>
  );

  return (
    <div>
      <div className="mb-4 flex items-center gap-2 md:hidden">
        <Button variant="secondary" size="sm" onClick={() => setSheetOpen(true)} className="gap-1.5">
          <SlidersHorizontal className="h-4 w-4" /> {t("filterBtn")}
        </Button>
        <SortSelect current={current.sort} onChange={(v) => apply({ sort: v })} labels={SORT_LABELS} ariaLabel={t("sort")} />
      </div>

      <aside className="hidden md:block">
        {Filters}
        <div className="mt-6 border-t border-border pt-4">
          <h3 className="mb-2 text-sm font-medium text-fg">{t("sort")}</h3>
          <SortSelect current={current.sort} onChange={(v) => apply({ sort: v })} labels={SORT_LABELS} ariaLabel={t("sort")} full />
        </div>
      </aside>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen} title={t("filterTitle")}>
        {Filters}
        <div className="mt-4">
          <Button className="w-full" onClick={() => setSheetOpen(false)} disabled={pending}>
            {t("done")}
          </Button>
        </div>
      </Sheet>
    </div>
  );
}

function SortSelect({
  current,
  onChange,
  labels,
  ariaLabel,
  full,
}: {
  current: string;
  onChange: (v: string) => void;
  labels: Record<string, string>;
  ariaLabel: string;
  full?: boolean;
}) {
  return (
    <select
      value={current}
      onChange={(e) => onChange(e.target.value)}
      aria-label={ariaLabel}
      className={cn(
        "h-9 rounded-[var(--radius-md)] border border-border-strong bg-bg px-2 text-sm text-fg focus-visible:border-gold focus-visible:outline-none",
        full ? "w-full" : "",
      )}
    >
      {CATALOG_SORTS.map((s) => (
        <option key={s} value={s}>
          {labels[s]}
        </option>
      ))}
    </select>
  );
}

export function ClearSearchChip({ q }: { q: string }) {
  const t = useTranslations("shop");
  const router = useRouter();
  const sp = useSearchParams();
  if (!q) return null;
  const remove = () => {
    const next = new URLSearchParams(sp.toString());
    next.delete("q");
    router.push(`/shop?${next.toString()}`);
  };
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/10 px-3 py-1 text-sm text-gold">
      “{q}”
      <button type="button" onClick={remove} aria-label={t("removeSearch")}>
        <X className="h-3.5 w-3.5" />
      </button>
    </span>
  );
}
