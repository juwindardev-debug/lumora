import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Star rating display. Renders 5 stars with a gold overlay clipped to the
 * average, plus an accessible text label. Server-component safe.
 */
export function RatingStars({
  value,
  count,
  size = 14,
  showValue = true,
  className,
}: {
  value: number;
  count?: number;
  size?: number;
  showValue?: boolean;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, (value / 5) * 100));
  return (
    <span
      className={cn("inline-flex items-center gap-1.5", className)}
      aria-label={`Rating ${value.toFixed(1)} dari 5${count != null ? `, ${count} ulasan` : ""}`}
    >
      <span className="relative inline-block" style={{ lineHeight: 0 }}>
        <span className="flex text-border-strong">
          {[0, 1, 2, 3, 4].map((i) => (
            <Star key={i} width={size} height={size} strokeWidth={1.5} />
          ))}
        </span>
        <span className="absolute inset-0 flex overflow-hidden text-gold" style={{ width: `${pct}%` }}>
          {[0, 1, 2, 3, 4].map((i) => (
            <Star key={i} width={size} height={size} strokeWidth={1.5} fill="currentColor" />
          ))}
        </span>
      </span>
      {showValue ? (
        <span className="text-xs text-muted">
          {value > 0 ? value.toFixed(1) : "Baru"}
          {count != null && count > 0 ? ` (${count})` : ""}
        </span>
      ) : null}
    </span>
  );
}
