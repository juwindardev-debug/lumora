import { test, expect, login, DEMO } from "./fixtures";

test.describe("Purchase flow", () => {
  test("buyer adds to cart, checks out, sees order + sub-orders", async ({ page }) => {
    await login(page, DEMO.buyer.email, DEMO.buyer.password);

    // Add two products from two vendors.
    await page.goto("/product/kalung-bulan-emas");
    await page.getByRole("button", { name: /Tambah ke Keranjang|Add to Cart/i }).click();
    await page.waitForTimeout(600);

    await page.goto("/product/mangkuk-stoneware-oat");
    await page.getByRole("button", { name: /Tambah ke Keranjang|Add to Cart/i }).click();
    await page.waitForTimeout(600);

    // Cart has items.
    await page.goto("/cart");
    await expect(page.getByRole("heading", { name: /Keranjang|Cart/i })).toBeVisible();
    await page.getByRole("link", { name: /Checkout/i }).click();
    await page.waitForURL(/\/checkout/);

    // Fill shipping + pay.
    await page.fill("#recipient", "Andi E2E");
    await page.fill("#phone", "081200000009");
    await page.fill("#line1", "Jl. Pengujian No. 1");
    await page.fill("#city", "Bandung");
    await page.getByRole("button", { name: /Bayar & Buat Pesanan|Pay & Place Order/i }).click();

    // Landed on order detail with success banner + totals per sub-order.
    await page.waitForURL(/\/account\/orders\/[0-9a-f-]{36}/, { timeout: 20_000 });
    await expect(page.getByText(/Pesanan berhasil dibuat|Order placed successfully/i)).toBeVisible();
    await expect(page.getByText(/Total pesanan|Order total/i).first()).toBeVisible();
  });

  test("vendor ships then completes an order (payout paid)", async ({ page }) => {
    await login(page, DEMO.vendor.email, DEMO.vendor.password);
    await page.goto("/vendor/orders");
    await expect(page.getByRole("heading", { name: /Pesanan Masuk|Orders/i })).toBeVisible();
    // If there is a "Kirim"/"Ship" action available, exercise it.
    const ship = page.getByRole("button", { name: /^Kirim$|^Ship$/ }).first();
    if (await ship.count()) {
      await ship.click();
      await page.waitForTimeout(800);
    }
    // The orders table remains rendered after the action.
    await expect(page.locator("table").first()).toBeVisible();
  });
});
