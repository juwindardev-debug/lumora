/**
 * Live purchase proof: log in, add 2 products from 2 vendors, checkout,
 * confirm an order was created on the deployed site (exercises Netlify + Neon write path).
 *   BASE_URL=https://lumora-g8d7.netlify.app node scripts/live-purchase.mjs
 */
import { chromium } from "@playwright/test";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const EMAIL = "buyer@lumora.test";
const PASS = "Password123!";

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();

async function login() {
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.fill("#email", EMAIL);
  await page.fill("#password", PASS);
  await Promise.all([
    page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 30000 }),
    page.getByRole("button", { name: /Masuk|Sign in/i }).click(),
  ]);
}

try {
  await login();
  for (const slug of ["kalung-bulan-emas", "mangkuk-stoneware-oat"]) {
    await page.goto(`${BASE}/product/${slug}`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Tambah ke Keranjang|Add to Cart/i }).click();
    await page.waitForTimeout(900);
  }
  await page.goto(`${BASE}/cart`, { waitUntil: "networkidle" });
  await page.getByRole("link", { name: /Checkout/i }).click();
  await page.waitForURL(/\/checkout/, { timeout: 20000 });
  await page.fill("#recipient", "Live E2E");
  await page.fill("#phone", "081200000123");
  await page.fill("#line1", "Jl. Live Deploy No. 9");
  await page.fill("#city", "Jakarta");
  await page.getByRole("button", { name: /Bayar & Buat Pesanan|Pay & Place Order/i }).click();
  await page.waitForURL(/\/account\/orders\/[0-9a-f-]{36}/, { timeout: 30000 });
  const ok = await page.getByText(/Pesanan berhasil dibuat|Order placed successfully/i).isVisible();
  console.log("LIVE PURCHASE:", ok ? "OK — order created on deployed site" : "FAIL — no success banner");
  console.log("order url:", page.url());
} catch (e) {
  console.error("LIVE PURCHASE FAILED:", e.message);
  process.exitCode = 1;
} finally {
  await browser.close();
}
