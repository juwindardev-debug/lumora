"use client";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

export interface PlatformPointDTO {
  date: string;
  gmv: number;
  commission: number;
}

function formatShortRupiah(cents: number): string {
  const r = Math.round(cents / 100);
  if (r >= 1_000_000) return `${(r / 1_000_000).toFixed(1)}jt`;
  if (r >= 1_000) return `${Math.round(r / 1_000)}rb`;
  return String(r);
}

/** Platform GMV vs commission area chart (recharts). Values are cents. */
export function PlatformChart({ data }: { data: PlatformPointDTO[] }) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="pgGmv" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="oklch(0.62 0.18 300)" stopOpacity={0.4} />
              <stop offset="100%" stopColor="oklch(0.62 0.18 300)" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="pgComm" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="oklch(0.80 0.13 85)" stopOpacity={0.5} />
              <stop offset="100%" stopColor="oklch(0.80 0.13 85)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.34 0.016 280)" vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fill: "oklch(0.72 0.012 280)", fontSize: 11 }}
            tickFormatter={(v: string) => v.slice(5)}
            axisLine={{ stroke: "oklch(0.34 0.016 280)" }}
            tickLine={false}
            minTickGap={16}
          />
          <YAxis
            tick={{ fill: "oklch(0.72 0.012 280)", fontSize: 11 }}
            tickFormatter={formatShortRupiah}
            axisLine={false}
            tickLine={false}
            width={48}
          />
          <Tooltip
            contentStyle={{
              background: "oklch(0.21 0.014 280)",
              border: "1px solid oklch(0.34 0.016 280)",
              borderRadius: 10,
              fontSize: 12,
              color: "oklch(0.96 0.005 280)",
            }}
            labelStyle={{ color: "oklch(0.72 0.012 280)" }}
            formatter={(value, name) => {
              const cents = Number(value) || 0;
              const label = name === "gmv" ? "GMV" : "Komisi";
              const fmt = new Intl.NumberFormat("id-ID", {
                style: "currency",
                currency: "IDR",
                maximumFractionDigits: 0,
              }).format(cents / 100);
              return [fmt, label];
            }}
          />
          <Area type="monotone" dataKey="gmv" stroke="oklch(0.62 0.18 300)" strokeWidth={1.5} fill="url(#pgGmv)" />
          <Area type="monotone" dataKey="commission" stroke="oklch(0.80 0.13 85)" strokeWidth={2} fill="url(#pgComm)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
