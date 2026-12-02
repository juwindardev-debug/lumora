import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const PUBLIC_PAGES = ["/", "/shop", "/login", "/register"];

test.describe("Storefront & accessibility (axe)", () => {
  for (const path of PUBLIC_PAGES) {
    test(`public page ${path} loads with no critical a11y violations`, async ({ page }) => {
      const resp = await page.goto(path);
      expect(resp?.status()).toBeLessThan(400);

      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa"])
        .analyze();
      // Fail only on serious/critical to keep signal high.
      const serious = results.violations.filter(
        (v) => v.impact === "critical" || v.impact === "serious",
      );
      expect(
        serious,
        serious.map((v) => `${v.id}: ${v.help}`).join("\n"),
      ).toEqual([]);
    });
  }

  test("catalog filter + search works", async ({ page }) => {
    await page.goto("/shop?q=kalung");
    await expect(page.getByText(/kalung/i).first()).toBeVisible();
    await page.goto("/shop?category=perhiasan");
    await expect(page.locator("main")).toBeVisible();
  });

  test("product detail shows price and add-to-cart", async ({ page }) => {
    await page.goto("/product/kalung-bulan-emas");
    await expect(page.getByRole("heading", { name: /Kalung Bulan Emas/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Tambah ke Keranjang|Add to Cart/i })).toBeVisible();
  });
});
