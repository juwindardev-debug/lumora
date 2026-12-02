export default function Home() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-6 text-center">
      {/* Ambient gold glow (decorative) */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-[36rem] w-[36rem] -translate-x-1/2 rounded-full opacity-30 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, oklch(0.80 0.13 85 / 0.55), transparent 60%)",
        }}
      />
      <span className="mb-6 rounded-full border border-gold/40 px-4 py-1 text-xs uppercase tracking-[0.25em] text-gold">
        Juwantara Digital Studio
      </span>
      <h1 className="font-display text-5xl font-semibold leading-tight tracking-tight sm:text-7xl">
        Lumora
      </h1>
      <p className="mt-4 max-w-xl text-balance text-muted">
        A premium multi-vendor marketplace — curated products from independent sellers,
        presented with a quiet-luxury experience.
      </p>
      <div className="mt-8 flex items-center gap-3">
        <a
          href="/shop"
          className="rounded-full bg-gold px-6 py-3 text-sm font-medium text-gold-foreground transition-opacity hover:opacity-90"
        >
          Jelajahi Katalog
        </a>
        <a
          href="/sell"
          className="rounded-full border border-border-strong px-6 py-3 text-sm font-medium text-fg transition-colors hover:border-gold hover:text-gold"
        >
          Mulai Berjualan
        </a>
      </div>
      <p className="mt-16 font-mono text-xs text-muted">
        M0 · fondasi siap — scaffold, tokens, skema &amp; migrasi
      </p>
    </main>
  );
}
