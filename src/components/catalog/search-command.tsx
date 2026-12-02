"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import { Search, Package, ArrowRight } from "lucide-react";
import { formatIDR } from "@/lib/domain/money";
import { cn } from "@/lib/utils";

interface Hit {
  id: string;
  name: string;
  slug: string;
  priceCents: number;
  vendorName: string;
}

/**
 * Global search command palette (cmdk). Opens with ⌘K / Ctrl+K, debounced
 * product search via /api/products/search, keyboard-navigable results.
 */
export function SearchCommand({ className }: { className?: string }) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [hits, setHits] = React.useState<Hit[]>([]);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  React.useEffect(() => {
    const term = query.trim();
    if (!open || term.length === 0) {
      setHits([]);
      return;
    }
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/products/search?q=${encodeURIComponent(term)}`);
        const data = (await res.json()) as { items: Hit[] };
        setHits(data.items ?? []);
      } catch {
        setHits([]);
      } finally {
        setLoading(false);
      }
    }, 220);
    return () => clearTimeout(t);
  }, [query, open]);

  const go = (href: string) => {
    setOpen(false);
    setQuery("");
    router.push(href);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "flex h-10 w-full items-center gap-2 rounded-full border border-border-strong bg-bg px-4 text-sm text-muted transition-colors hover:border-gold/40 hover:text-fg",
          className,
        )}
        aria-label="Cari produk"
      >
        <Search className="h-4 w-4" />
        <span className="flex-1 text-left">Cari produk…</span>
        <kbd className="hidden rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-muted sm:inline">
          ⌘K
        </kbd>
      </button>

      <Command.Dialog
        open={open}
        onOpenChange={setOpen}
        label="Pencarian produk"
        shouldFilter={false}
        className="fixed left-1/2 top-[15%] z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface shadow-2xl"
        overlayClassName="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
      >
        <div className="flex items-center gap-2 border-b border-border px-4">
          <Search className="h-4 w-4 text-muted" />
          <Command.Input
            value={query}
            onValueChange={setQuery}
            placeholder="Ketik nama produk…"
            className="h-12 w-full bg-transparent text-sm text-fg placeholder:text-muted focus:outline-none"
          />
        </div>
        <Command.List className="max-h-80 overflow-y-auto p-2">
          {loading ? <div className="px-3 py-6 text-center text-sm text-muted">Mencari…</div> : null}
          <Command.Empty className="px-3 py-6 text-center text-sm text-muted">
            {query.trim() ? "Tidak ada produk cocok." : "Ketik untuk mencari."}
          </Command.Empty>
          {hits.length > 0 ? (
            <Command.Group
              heading="Produk"
              className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wide [&_[cmdk-group-heading]]:text-muted"
            >
              {hits.map((h) => (
                <Command.Item
                  key={h.id}
                  value={h.slug}
                  onSelect={() => go(`/product/${h.slug}`)}
                  className="flex cursor-pointer items-center gap-3 rounded-[var(--radius-md)] px-3 py-2 text-sm text-fg aria-selected:bg-gold/10 aria-selected:text-gold"
                >
                  <Package className="h-4 w-4 shrink-0" />
                  <span className="flex-1 truncate">
                    {h.name}
                    <span className="ml-2 text-xs text-muted">{h.vendorName}</span>
                  </span>
                  <span className="text-xs text-gold tabular-nums">{formatIDR(h.priceCents)}</span>
                </Command.Item>
              ))}
            </Command.Group>
          ) : null}
          <Command.Group
            heading="Navigasi"
            className="mt-1 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wide [&_[cmdk-group-heading]]:text-muted"
          >
            <Command.Item
              value="Katalog semua produk"
              onSelect={() => go("/shop")}
              className="flex cursor-pointer items-center gap-3 rounded-[var(--radius-md)] px-3 py-2 text-sm text-fg aria-selected:bg-gold/10 aria-selected:text-gold"
            >
              <ArrowRight className="h-4 w-4" /> Lihat semua produk
            </Command.Item>
          </Command.Group>
        </Command.List>
      </Command.Dialog>
    </>
  );
}
