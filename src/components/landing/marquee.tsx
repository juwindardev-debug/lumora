/** CSS-only infinite marquee. Duplicates the row so the loop is seamless. */
export function Marquee({ items }: { items: string[] }) {
  const row = [...items, ...items];
  return (
    <div className="marquee-mask overflow-hidden border-y border-border py-4">
      <div className="animate-marquee flex w-max items-center gap-10 whitespace-nowrap">
        {row.map((label, i) => (
          <span key={i} className="flex items-center gap-10 text-sm uppercase tracking-[0.25em] text-muted">
            {label}
            <span className="text-gold" aria-hidden>
              ✦
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
