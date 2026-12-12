import { test, expect } from "@playwright/test";
import { ensureBusiness, resetBusiness } from "./helpers/auth";

test.beforeEach(async ({ page }) => {
  await resetBusiness();
  await ensureBusiness(page);
});

test.afterAll(async () => {
  await resetBusiness();
});

test("manifest makes the app installable", async ({ request }) => {
  const res = await request.get("/manifest.webmanifest");
  expect(res.ok()).toBe(true);
  const manifest = await res.json();
  expect(manifest.name).toBe("LekkaLoop");
  expect(manifest.display).toBe("standalone");
  expect(manifest.start_url).toBe("/home");
  expect(manifest.theme_color).toBe("#1e2a4a");
  expect(manifest.background_color).toBe("#fbf8f3");
  const sizes = (manifest.icons as { sizes: string; purpose?: string }[]).map((i) => `${i.sizes}:${i.purpose ?? "any"}`);
  expect(sizes).toContain("512x512:any");
  expect(sizes).toContain("192x192:any");
  expect(sizes).toContain("512x512:maskable");
  for (const icon of manifest.icons as { src: string }[]) {
    const img = await request.get(icon.src);
    expect(img.ok()).toBe(true);
    expect(img.headers()["content-type"]).toContain("image/png");
  }
});

test("service worker registers on /home", async ({ page }) => {
  await page.goto("/home");
  const scope = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    return reg.scope;
  });
  expect(scope).toMatch(/\/$/);
});

test("offline navigation shows the offline page", async ({ page, context }) => {
  await page.goto("/home");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  // Wait until the worker controls this page.
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.goto("/members").catch(() => {});
  await expect(page.getByText("You're offline", { exact: false })).toBeVisible();
  await expect(page.getByText("connect to save changes", { exact: false })).toBeVisible();
  await context.setOffline(false);
});

test("authenticated pages and data are never cached by the service worker", async ({ page }) => {
  await page.goto("/home");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  const cached = await page.evaluate(async () => {
    const urls: string[] = [];
    for (const name of await caches.keys()) {
      for (const req of await (await caches.open(name)).keys()) urls.push(new URL(req.url).pathname);
    }
    return urls;
  });
  for (const path of cached) {
    expect(path === "/offline" || path.startsWith("/_next/static/") || path.startsWith("/icons/")).toBe(true);
  }
  expect(cached).toContain("/offline");
});

test("pages link the new tab icon and the home-screen icon", async ({ page, request }) => {
  await page.goto("/privacy");
  const icon = await page.locator('link[rel="icon"]').first().getAttribute("href");
  expect(icon).toMatch(/^\/icon\.png/);
  const res = await request.get(icon!);
  expect(res.headers()["content-type"]).toContain("image/png");
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute("href", "/icons/apple-touch-icon.png");
});
