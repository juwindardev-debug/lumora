/**
 * Capture showcase screenshots from a running server (seeded DB).
 *   node scripts/screenshots.mjs            (defaults to http://localhost:3000)
 *   BASE_URL=https://... node scripts/screenshots.mjs
 *
 * Output: docs/screenshots/*.png  (dark theme, desktop 1440x900)
 */
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const OUT = "docs/screenshots";
mkdirSync(OUT, { recursive: true });

const DEMO = {
  buyer: { email: "buyer@lumora.test", password: "Password123!" },
  vendor: { email: "vendor.atelier@lumora.test", password: "Password123!" },
  admin: { email: "admin@lumora.test", password: "Password123!" },
};

async function login(page, email, password) {
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.fill("#email", email);
  await page.fill("#password", password);
  await Promise.all([
    page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 20000 }),
    page.getByRole("button", { name: /Masuk|Sign in/i }).click(),
  ]);
}

async function triggerReveals(page) {
  // Scroll through the page so motion `whileInView` reveals fire, then back up.
  await page.evaluate(async () => {
    const step = 500;
    const h = document.body.scrollHeight;
    for (let y = 0; y <= h; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 90));
    }
    window.scrollTo(0, 0);
    await new Promise((r) => setTimeout(r, 300));
  });
}

async function shot(page, path, name, { wait = 1200, full = false } = {}) {
  await page.goto(`${BASE}${path}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(wait); // let reveals/3D settle
  await triggerReveals(page);
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: full });
  console.log("captured", name);
}

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();

// Landing — capture with a tall viewport so every reveal section is in view.
const tallCtx = await browser.newContext({ viewport: { width: 1440, height: 2600 }, deviceScaleFactor: 1 });
const tallPage = await tallCtx.newPage();
await tallPage.goto(`${BASE}/`, { waitUntil: "networkidle" });
await tallPage.waitForTimeout(2800);
await tallPage.screenshot({ path: `${OUT}/01-landing.png`, fullPage: false });
console.log("captured 01-landing");

await shot(page, "/shop", "02-shop");
await shot(page, "/product/kalung-bulan-emas", "03-product");
await shot(page, "/store/atelier-senja", "04-vendor-store");

// Buyer flow
await login(page, DEMO.buyer.email, DEMO.buyer.password);
await page.goto(`${BASE}/product/kalung-bulan-emas`, { waitUntil: "networkidle" });
await page.getByRole("button", { name: /Tambah ke Keranjang|Add to Cart/i }).click();
await page.waitForTimeout(700);
await shot(page, "/cart", "05-cart");
await shot(page, "/checkout", "06-checkout");
await shot(page, "/account/orders", "07-orders");

// Vendor
const vctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const vpage = await vctx.newPage();
await login(vpage, DEMO.vendor.email, DEMO.vendor.password);
await shot(vpage, "/vendor", "08-vendor-dashboard", { wait: 2000 });
await shot(vpage, "/vendor/orders", "09-vendor-orders");
await shot(vpage, "/vendor/products", "10-vendor-products");

// Admin
const actx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const apage = await actx.newPage();
await login(apage, DEMO.admin.email, DEMO.admin.password);
await shot(apage, "/admin", "11-admin-dashboard", { wait: 2000 });
await shot(apage, "/admin/vendors", "12-admin-vendors");
await shot(apage, "/admin/categories", "13-admin-categories");

// Light theme (landing)
const lctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const lpage = await lctx.newPage();
await lpage.addInitScript(() => localStorage.setItem("theme", "light"));
await lpage.goto(`${BASE}/`, { waitUntil: "networkidle" });
await lpage.waitForTimeout(1500);
await lpage.screenshot({ path: `${OUT}/14-landing-light.png`, fullPage: false });
console.log("captured 14-landing-light");

// Mobile (responsive) — 390x844 (iPhone-ish)
const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const mpage = await mctx.newPage();
async function mshot(path, name, wait = 1500) {
  await mpage.goto(`${BASE}${path}`, { waitUntil: "networkidle" });
  await mpage.waitForTimeout(wait);
  await mpage.screenshot({ path: `${OUT}/${name}.png`, fullPage: false });
  console.log("captured", name);
}
await mshot("/", "15-mobile-landing", 2600);
await mshot("/shop", "16-mobile-shop");
await mshot("/product/kalung-bulan-emas", "17-mobile-product");

// Light theme — app pages (authenticated) + shop
async function lightShot(email, path, name) {
  const c = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await c.addInitScript(() => localStorage.setItem("theme", "light"));
  const p = await c.newPage();
  if (email) await login(p, email, "Password123!");
  await p.goto(`${BASE}${path}`, { waitUntil: "networkidle" });
  await p.waitForTimeout(1800);
  await p.screenshot({ path: `${OUT}/${name}.png` });
  await c.close();
  console.log("captured", name);
}
await lightShot(null, "/shop", "18-shop-light");
await lightShot(DEMO.vendor.email, "/vendor", "19-vendor-dashboard-light");
await lightShot(DEMO.admin.email, "/admin", "20-admin-dashboard-light");

await browser.close();
console.log("done ->", OUT);
