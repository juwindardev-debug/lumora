"use client";

import dynamic from "next/dynamic";
import type { PlatformPointDTO } from "@/components/admin/platform-chart";

const PlatformChart = dynamic(
  () => import("@/components/admin/platform-chart").then((m) => m.PlatformChart),
  {
    ssr: false,
    loading: () => (
      <div className="grid h-64 w-full place-items-center rounded-[var(--radius-md)] border border-border bg-surface-2 text-sm text-muted">
        Memuat grafik…
      </div>
    ),
  },
);

export function PlatformChartLazy({ data }: { data: PlatformPointDTO[] }) {
  return <PlatformChart data={data} />;
}
