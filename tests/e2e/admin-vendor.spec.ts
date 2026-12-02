import { test, expect, login, DEMO } from "./fixtures";
import AxeBuilder from "@axe-core/playwright";

test.describe("Admin & vendor dashboards", () => {
  test("admin can open dashboard, orders, categories", async ({ page }) => {
    await login(page, DEMO.admin.email, DEMO.admin.password);
    for (const path of ["/admin", "/admin/orders", "/admin/categories", "/admin/vendors"]) {
      const resp = await page.goto(path);
      expect(resp?.status()).toBeLessThan(400);
      await expect(page.getByRole("heading").first()).toBeVisible();
    }
  });

  test("vendor dashboard is accessible with no serious a11y issues", async ({ page }) => {
    await login(page, DEMO.vendor.email, DEMO.vendor.password);
    await page.goto("/vendor");
    await expect(page.getByRole("heading").first()).toBeVisible();

    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    const serious = results.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
    expect(serious, serious.map((v) => `${v.id}: ${v.help}`).join("\n")).toEqual([]);
  });

  test("protected route redirects anonymous users to login", async ({ page }) => {
    const resp = await page.goto("/admin");
    await expect(page).toHaveURL(/\/login/);
    expect(resp?.status()).toBeLessThan(400);
  });
});
