/**
 * Motion policy — decides whether cinematic effects may run.
 *
 * Accessibility & robustness first: if the user prefers reduced motion we skip
 * 3D and scroll animations entirely; if WebGL is unavailable we skip the 3D hero
 * and show a static fallback. The pure predicates are unit-tested; the runtime
 * reader safely probes the browser.
 */

export interface MotionEnv {
  reducedMotion: boolean;
  webgl: boolean;
}

/** Scroll/entrance animations are allowed unless the user prefers reduced motion. */
export function animationsAllowed(env: MotionEnv): boolean {
  return !env.reducedMotion;
}

/** The 3D hero runs only when motion is allowed AND WebGL is available. */
export function threeDAllowed(env: MotionEnv): boolean {
  return !env.reducedMotion && env.webgl;
}

/** Probe the browser for reduced-motion preference and WebGL support. */
export function readMotionEnv(): MotionEnv {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return { reducedMotion: true, webgl: false };
  }
  let reducedMotion = false;
  try {
    reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  } catch {
    reducedMotion = false;
  }
  let webgl = false;
  try {
    const canvas = document.createElement("canvas");
    webgl = !!(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    webgl = false;
  }
  return { reducedMotion, webgl };
}
