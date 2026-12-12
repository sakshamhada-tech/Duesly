import { expect, test } from "@playwright/test";
import { ensureBusiness } from "./helpers/auth";

// Next prefetches loading screens only in production builds, so this runs against one:
// PROD_BASE_URL=http://localhost:3001 npx playwright test tests/e2e/navigation.spec.ts
// Sign-in happens on the dev server; localhost cookies are shared across ports.
const PROD = process.env.PROD_BASE_URL;

test("a slow page shows a loading screen straight after the click", async ({ page }) => {
  test.skip(!PROD, "needs a production build (set PROD_BASE_URL)");
  await ensureBusiness(page);
  await page.goto(`${PROD}/home`);
  await page.waitForLoadState("networkidle");

  // Hold the server's answer for the Members page (not its prefetch) so the wait is visible.
  await page.route(/\/members(\?.*)?$/, async (route) => {
    if (route.request().headers()["next-router-prefetch"]) return route.continue();
    await new Promise((r) => setTimeout(r, 3000));
    await route.continue();
  });

  await page.getByRole("link", { name: "Members", exact: true }).locator("visible=true").first().click();
  await expect(page.getByRole("status", { name: "Loading" })).toBeVisible({ timeout: 1500 });
  await expect(page.getByRole("heading", { level: 1, name: "Members" })).toBeVisible({ timeout: 10000 });
  await expect(page.getByRole("status", { name: "Loading" })).toHaveCount(0);
});
