"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { CategoryWithCount } from "@/lib/services/catalog";
import { CATALOG_SORTS } from "@/lib/domain/catalog";

const SORT_LABELS: Record<string, string> = {
  newest: "Terbaru",
  "price-asc": "Harga: rendah → tinggi",
  "price-desc": "Harga: tinggi → rendah",
  rating: "Rating tertinggi",
  name: "Nama A–Z",
};

export function CatalogControls({
  categories,
  current,
}: {
  categories: CategoryWithCount[];
  current: { category: string | null; minPrice: string; maxPrice: string; minRating: string; sort: string };
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [sheetOpen, setSheetOpen] = useState(false);

  const [category, setCategory] = useState(current.category ?? "");
  const [minPrice, setMinPrice] = useState(current.minPrice);
  const [maxPrice, setMaxPrice] = useState(current.maxPrice);
  const [minRating, setMinRating] = useState(current.minRating);

  function apply(overrides: Record<string, string | null>) {
    const sp = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(overrides)) {
      if (v == null || v === "") sp.delete(k);
      else sp.set(k, v);
    }
    sp.delete("page"); // reset pagination on filter change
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
        <h3 className="mb-2 text-sm font-medium text-fg">Kategori</h3>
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
            <span>Semua</span>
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
        <h3 className="mb-2 text-sm font-medium text-fg">Harga (Rp)</h3>
        <div className="flex items-center gap-2">
          <Input
            inputMode="numeric"
            placeholder="Min"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value.replace(/\D/g, ""))}
            className="h-9"
            aria-label="Harga minimum"
          />
          <span className="text-muted">–</span>
          <Input
            inputMode="numeric"
            placeholder="Maks"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value.replace(/\D/g, ""))}
            className="h-9"
            aria-label="Harga maksimum"
          />
        </div>
        <Button
          size="sm"
          variant="secondary"
          className="mt-2 w-full"
          onClick={() => apply({ minPrice: minPrice || null, maxPrice: maxPrice || null })}
        >
          Terapkan harga
        </Button>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-medium text-fg">Rating minimum</h3>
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
                minRating === r
                  ? "border-gold/50 bg-gold/10 text-gold"
                  : "border-border-strong text-muted hover:text-fg",
              )}
            >
              {r ? `${r}★+` : "Semua"}
            </button>
          ))}
        </div>
      </div>

      <Button size="sm" variant="ghost" className="w-full" onClick={resetAll}>
        Reset filter
      </Button>
    </div>
  );

  return (
    <div>
      {/* Mobile: filter button + sort */}
      <div className="mb-4 flex items-center gap-2 md:hidden">
        <Button variant="secondary" size="sm" onClick={() => setSheetOpen(true)} className="gap-1.5">
          <SlidersHorizontal className="h-4 w-4" /> Filter
        </Button>
        <SortSelect current={current.sort} onChange={(v) => apply({ sort: v })} />
      </div>

      {/* Desktop: sidebar filters */}
      <aside className="hidden md:block">
        {Filters}
        <div className="mt-6 border-t border-border pt-4">
          <h3 className="mb-2 text-sm font-medium text-fg">Urutkan</h3>
          <SortSelect current={current.sort} onChange={(v) => apply({ sort: v })} full />
        </div>
      </aside>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen} title="Filter">
        {Filters}
        <div className="mt-4">
          <Button className="w-full" onClick={() => setSheetOpen(false)} disabled={pending}>
            Selesai
          </Button>
        </div>
      </Sheet>
    </div>
  );
}

function SortSelect({
  current,
  onChange,
  full,
}: {
  current: string;
  onChange: (v: string) => void;
  full?: boolean;
}) {
  return (
    <select
      value={current}
      onChange={(e) => onChange(e.target.value)}
      aria-label="Urutkan produk"
      className={cn(
        "h-9 rounded-[var(--radius-md)] border border-border-strong bg-bg px-2 text-sm text-fg focus-visible:border-gold focus-visible:outline-none",
        full ? "w-full" : "",
      )}
    >
      {CATALOG_SORTS.map((s) => (
        <option key={s} value={s}>
          {SORT_LABELS[s]}
        </option>
      ))}
    </select>
  );
}

export function ClearSearchChip({ q }: { q: string }) {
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
      <button type="button" onClick={remove} aria-label="Hapus pencarian">
        <X className="h-3.5 w-3.5" />
      </button>
    </span>
  );
}
