/**
 * Measure landing LCP + app TTFB on a live URL (or local). Chromium via Playwright.
 *   BASE_URL=https://lumora-g8d7.netlify.app node scripts/measure-perf.mjs
 */
import { chromium } from "@playwright/test";

const BASE = process.env.BASE_URL || "http://localhost:3000";

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });

async function measure(url, { lcp = false } = {}) {
  const page = await ctx.newPage();
  if (lcp) {
    await page.addInitScript(() => {
      window.__lcp = 0;
      try {
        const po = new PerformanceObserver((list) => {
          for (const e of list.getEntries()) window.__lcp = e.startTime;
        });
        po.observe({ type: "largest-contentful-paint", buffered: true });
      } catch {}
    });
  }
  const ttfbSamples = [];
  const lcpSamples = [];
  for (let i = 0; i < 3; i++) {
    await page.goto(url, { waitUntil: "load", timeout: 45000 });
    await page.waitForTimeout(1200);
    const nav = await page.evaluate(() => {
      const n = performance.getEntriesByType("navigation")[0];
      return { ttfb: n ? n.responseStart - n.startTime : null };
    });
    ttfbSamples.push(nav.ttfb);
    if (lcp) {
      const v = await page.evaluate(() => window.__lcp || null);
      lcpSamples.push(v);
    }
  }
  await page.close();
  const med = (a) => {
    const v = a.filter((x) => typeof x === "number").sort((x, y) => x - y);
    return v.length ? v[Math.floor(v.length / 2)] : null;
  };
  return { ttfb: med(ttfbSamples), lcp: lcp ? med(lcpSamples) : null };
}

const home = await measure(`${BASE}/`, { lcp: true });
const shop = await measure(`${BASE}/shop`);
const vendor = await measure(`${BASE}/vendor`);

const fmt = (v) => (v == null ? "n/a" : `${Math.round(v)} ms`);
console.log("URL:", BASE);
console.log(`Landing  LCP  : ${fmt(home.lcp)}`);
console.log(`Landing  TTFB : ${fmt(home.ttfb)}`);
console.log(`/shop    TTFB : ${fmt(shop.ttfb)}`);
console.log(`/vendor  TTFB : ${fmt(vendor.ttfb)} (redirect if anon)`);

await browser.close();
