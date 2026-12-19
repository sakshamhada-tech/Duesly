import { test, expect, type Page } from "@playwright/test";

async function startDemo(page: Page): Promise<void> {
  await page.goto("/login");
  await page.getByRole("button", { name: "Try a demo, no sign-in" }).click();
  await page.waitForURL(/\/home$/);
}

test("a visitor can open the demo gym without signing in", async ({ page }) => {
  await startDemo(page);
  await expect(page.getByText("This is a demo with sample members.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "FitZone Gym (demo)" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Overdue\s*6/ })).toBeVisible();
});

test("the front page offers the demo too", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Try a demo, no sign-in" }).click();
  await page.waitForURL(/\/home$/);
});

test("demo links never carry a member's phone number", async ({ page }) => {
  await startDemo(page);
  await page.goto("/remind");
  const hrefs = await page.locator('a[href^="https://wa.me/"]').evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  expect(hrefs.length).toBeGreaterThan(0);
  for (const href of hrefs) expect(href).toMatch(/^https:\/\/wa\.me\/\?text=/);

  await page.goto("/members");
  await page.getByRole("link", { name: /Aarav Sharma/ }).first().click();
  await page.waitForURL(/\/members\/[0-9a-f-]{36}$/);
  await expect(page.locator('a[href^="tel:"]')).toHaveCount(0);
});

test("reset puts the demo back to how it started", async ({ page }) => {
  await startDemo(page);
  await page.goto("/members/new");
  await page.getByLabel("Name").fill("Visitor Test");
  await page.getByLabel("Phone").fill("9812300001");
  await page.getByRole("button", { name: "Add member" }).click();
  await page.waitForURL(/\/members\/[0-9a-f-]{36}$/);

  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Reset demo" }).click();
  await page.waitForURL(/\/home$/);
  await expect(page.getByRole("link", { name: /Overdue\s*6/ })).toBeVisible();
  await page.goto("/members");
  await expect(page.getByText("Visitor Test")).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Aarav Sharma/ }).first()).toBeVisible();
});

test("start for real ends the demo and shows sign-in", async ({ page }) => {
  await startDemo(page);
  await page.getByRole("button", { name: "Start for real →" }).click();
  await page.waitForURL(/\/login$/);
  await page.goto("/home");
  await page.waitForURL(/\/login$/);
});
