import { test as base, expect, type Page } from "@playwright/test";

export const DEMO = {
  buyer: { email: "buyer@lumora.test", password: "Password123!" },
  vendor: { email: "vendor.atelier@lumora.test", password: "Password123!" },
  admin: { email: "admin@lumora.test", password: "Password123!" },
};

/** Log in via the credentials form and wait for the post-login navigation. */
export async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.fill("#email", email);
  await page.fill("#password", password);
  await Promise.all([
    page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 15_000 }),
    page.getByRole("button", { name: /Masuk|Sign in/i }).click(),
  ]);
}

export const test = base;
export { expect };
