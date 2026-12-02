"use client";

import dynamic from "next/dynamic";
import type { RevenuePointDTO } from "@/components/vendor/revenue-chart";

// Lazy-load recharts so it is NOT part of the initial vendor-page JS bundle.
const RevenueChart = dynamic(
  () => import("@/components/vendor/revenue-chart").then((m) => m.RevenueChart),
  {
    ssr: false,
    loading: () => (
      <div className="grid h-64 w-full place-items-center rounded-[var(--radius-md)] border border-border bg-surface-2 text-sm text-muted">
        Memuat grafik…
      </div>
    ),
  },
);

export function RevenueChartLazy({ data }: { data: RevenuePointDTO[] }) {
  return <RevenueChart data={data} />;
}
