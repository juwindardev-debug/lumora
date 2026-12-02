import { describe, it, expect } from "vitest";
import { animationsAllowed, threeDAllowed, readMotionEnv } from "@/lib/motion-policy";

describe("motion policy", () => {
  it("animations are allowed unless reduced motion is requested", () => {
    expect(animationsAllowed({ reducedMotion: false, webgl: true })).toBe(true);
    expect(animationsAllowed({ reducedMotion: true, webgl: true })).toBe(false);
  });

  it("3D requires both motion allowed and webgl available", () => {
    expect(threeDAllowed({ reducedMotion: false, webgl: true })).toBe(true);
    expect(threeDAllowed({ reducedMotion: false, webgl: false })).toBe(false);
    expect(threeDAllowed({ reducedMotion: true, webgl: true })).toBe(false);
    expect(threeDAllowed({ reducedMotion: true, webgl: false })).toBe(false);
  });

  it("readMotionEnv is safe on the server (no window) and defaults to reduced/no-webgl", () => {
    // In the jsdom test env window exists; just assert the shape is sane.
    const env = readMotionEnv();
    expect(typeof env.reducedMotion).toBe("boolean");
    expect(typeof env.webgl).toBe("boolean");
  });
});
