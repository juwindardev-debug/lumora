"use client";

import { useEffect } from "react";
import { readMotionEnv, animationsAllowed } from "@/lib/motion-policy";

/**
 * Landing-only scroll choreography. gsap + ScrollTrigger + Lenis are imported
 * dynamically INSIDE the effect so they never enter the shared/app bundle and
 * are only fetched when motion is allowed (not reduced). Elements opt in with
 * `data-reveal` (fade/rise on enter) or `data-parallax="0.2"`.
 */
export function ScrollFX() {
  useEffect(() => {
    const env = readMotionEnv();
    if (!animationsAllowed(env)) return;

    let ctx: { revert: () => void } | undefined;
    let cleanupFns: Array<() => void> = [];
    let cancelled = false;

    (async () => {
      const [{ gsap }, { ScrollTrigger }, { default: Lenis }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
        import("lenis"),
      ]);
      if (cancelled) return;

      gsap.registerPlugin(ScrollTrigger);

      // Smooth scroll (Lenis) driven by the gsap ticker, synced to ScrollTrigger.
      const lenisInstance = new Lenis({ duration: 1.1, smoothWheel: true });
      lenisInstance.on("scroll", ScrollTrigger.update);
      const tickerFn = (time: number) => lenisInstance.raf(time * 1000);
      gsap.ticker.add(tickerFn);
      gsap.ticker.lagSmoothing(0);
      cleanupFns.push(() => {
        gsap.ticker.remove(tickerFn);
        lenisInstance.destroy();
      });

      ctx = gsap.context(() => {
        // Entrance reveals.
        gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
          gsap.from(el, {
            opacity: 0,
            y: 28,
            duration: 0.8,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 85%" },
          });
        });

        // Parallax layers.
        gsap.utils.toArray<HTMLElement>("[data-parallax]").forEach((el) => {
          const speed = Number(el.dataset.parallax ?? "0.2") || 0.2;
          gsap.to(el, {
            yPercent: -speed * 100,
            ease: "none",
            scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true },
          });
        });
      });

      cleanupFns.push(() => ctx?.revert());
      cleanupFns.push(() => ScrollTrigger.getAll().forEach((t) => t.kill()));
    })();

    return () => {
      cancelled = true;
      cleanupFns.forEach((fn) => {
        try {
          fn();
        } catch {
          /* noop */
        }
      });
      cleanupFns = [];
    };
  }, []);

  return null;
}
