import { expect, test } from "@playwright/test";
import { ensureBusiness } from "./helpers/auth";

// Every page under Settings has a visible way back to its parent page.
const PAGES: { path: string; back: string; to: RegExp }[] = [
  { path: "/settings/business", back: "Settings", to: /\/settings$/ },
  { path: "/settings/plans", back: "Settings", to: /\/settings$/ },
  { path: "/settings/reminders", back: "Settings", to: /\/settings$/ },
  { path: "/settings/templates", back: "Settings", to: /\/settings$/ },
  { path: "/settings/import", back: "Settings", to: /\/settings$/ },
  { path: "/settings/plans/new", back: "Plans", to: /\/settings\/plans$/ },
];

test("every Settings page has a back link to its parent", async ({ page }) => {
  await ensureBusiness(page);
  for (const p of PAGES) {
    await page.goto(p.path);
    const back = page.getByRole("link", { name: `Back to ${p.back}` });
    await expect(back, p.path).toBeVisible();
    await back.click();
    await expect(page, p.path).toHaveURL(p.to);
  }
});

test("editing a plan has a back link to Plans", async ({ page }) => {
  await ensureBusiness(page);
  await page.goto("/settings/plans");
  const edit = page.locator('a[href^="/settings/plans/"]:not([href$="/new"])').first();
  if ((await edit.count()) === 0) {
    await page.goto("/settings/plans/new");
    await page.getByLabel("Name").fill("Monthly");
    await page.getByLabel(/Price/).fill("1000");
    await page.getByRole("button", { name: /Save/ }).click();
    await page.waitForURL(/\/settings\/plans$/);
  }
  await page.locator('a[href^="/settings/plans/"]:not([href$="/new"])').first().click();
  await page.waitForURL(/\/settings\/plans\/[^/]+$/);
  await page.getByRole("link", { name: "Back to Plans" }).click();
  await expect(page).toHaveURL(/\/settings\/plans$/);
});
