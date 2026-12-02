"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { readMotionEnv, threeDAllowed, type MotionEnv } from "@/lib/motion-policy";
import { HeroErrorBoundary } from "./hero-error-boundary";

// Lazy 3D scene — NOT part of the initial JS bundle; only fetched when allowed.
const HeroScene = dynamic(() => import("./hero-scene"), {
  ssr: false,
  loading: () => <StaticGem />,
});

/** Decorative static gem/glow — the LCP-friendly fallback (also SSR/default). */
function StaticGem() {
  return (
    <div className="grid h-full w-full place-items-center" aria-hidden>
      <div className="relative h-56 w-56">
        <div
          className="absolute inset-0 rounded-full opacity-40 blur-3xl"
          style={{ background: "radial-gradient(circle, oklch(0.80 0.13 85 / 0.7), transparent 65%)" }}
        />
        <div
          className="absolute inset-6 rounded-[38%] border border-gold/40"
          style={{
            background:
              "linear-gradient(135deg, oklch(0.86 0.11 90), oklch(0.70 0.14 70) 45%, oklch(0.55 0.12 60))",
            clipPath: "polygon(50% 0%, 92% 30%, 78% 100%, 22% 100%, 8% 30%)",
            boxShadow: "0 0 60px oklch(0.80 0.13 85 / 0.35)",
          }}
        />
      </div>
    </div>
  );
}

export function Hero3D() {
  const [env, setEnv] = useState<MotionEnv | null>(null);

  useEffect(() => {
    setEnv(readMotionEnv());
  }, []);

  // SSR + first paint: static gem (no 3D JS, good LCP). Upgrade after mount.
  if (!env) return <StaticGem />;

  if (!threeDAllowed(env)) return <StaticGem />;

  return (
    <HeroErrorBoundary fallback={<StaticGem />}>
      <HeroScene />
    </HeroErrorBoundary>
  );
}
