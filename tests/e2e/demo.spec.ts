import { test, expect, type Page } from "@playwright/test";
import { execSync } from "node:child_process";
import { tickAgree } from "./helpers/auth";

async function startDemo(page: Page): Promise<void> {
  await page.goto("/login");
  await tickAgree(page);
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
  await tickAgree(page);
  await page.getByRole("button", { name: "Try a demo, no sign-in" }).click();
  await page.waitForURL(/\/home$/);
});

test("demo links never carry a member's phone number", async ({ page }) => {
  await startDemo(page);
  await page.goto("/remind");
  const hrefs = await page.locator('a[href^="https://api.whatsapp.com/send"]').evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  expect(hrefs.length).toBeGreaterThan(0);
  for (const href of hrefs) expect(href).toMatch(/^https:\/\/api\.whatsapp\.com\/send\?text=/);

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

  // Resets are refused within 30 seconds of the last one, so age this demo first (local DB only).
  execSync(`npx supabase db query "update public.businesses set created_at = now() - interval '1 minute' where is_demo"`, { stdio: "ignore" });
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

test("a visitor whose demo gym is gone lands on sign-in, not in a loop", async ({ page }) => {
  await startDemo(page);
  // The gym goes but the anonymous sign-in stays (e.g. the tab closed mid-start). Local DB only.
  execSync(`npx supabase db query "delete from public.businesses where is_demo"`, { stdio: "ignore" });
  await page.goto("/home");
  await page.waitForURL(/\/login\?error=demoExpired$/);
  await expect(page.getByText("That demo has ended. Start a new one any time.").filter({ visible: true })).toBeVisible();
  await tickAgree(page);
  await page.getByRole("button", { name: "Try a demo, no sign-in" }).click();
  await page.waitForURL(/\/home$/);
});

test("resetting twice in a row explains the short wait", async ({ page }) => {
  await startDemo(page);
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Reset demo" }).click();
  await expect(page.getByText("The demo was just reset. Try again in a few seconds.")).toBeVisible();
});

test("in the demo, reminders can go straight to the visitor's own WhatsApp", async ({ page }) => {
  await startDemo(page);
  await page.goto("/remind");
  const box = page.getByLabel("Your WhatsApp number");
  await box.fill("12345");
  await page.getByRole("button", { name: "Use this number" }).click();
  await expect(page.getByText("Phone number is not a valid Indian mobile")).toBeVisible();

  await box.fill("98765 43210");
  await page.getByRole("button", { name: "Use this number" }).click();
  await expect(page.getByText("Demo reminders now open your chat: +91 98765 43210")).toBeVisible();
  const hrefs = await page.locator('a[href^="https://api.whatsapp.com/send"]').evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  expect(hrefs.length).toBeGreaterThan(0);
  for (const href of hrefs) expect(href).toMatch(/^https:\/\/api\.whatsapp\.com\/send\?phone=919876543210&text=/);
});

test("a visitor whose old demo was cleaned up can start a new one", async ({ page }) => {
  await startDemo(page);
  // The 24-hour clean-up deletes the demo and its anonymous sign-in, but the browser keeps the
  // old (HttpOnly) session cookie. Local DB only.
  execSync(`npx supabase db query "delete from public.businesses where is_demo"`, { stdio: "ignore" });
  execSync(`npx supabase db query "delete from auth.users where is_anonymous"`, { stdio: "ignore" });
  await page.goto("/login");
  await tickAgree(page);
  await page.getByRole("button", { name: "Try a demo, no sign-in" }).click();
  await page.waitForURL(/\/home$/);
  await expect(page.getByRole("heading", { name: "FitZone Gym (demo)" })).toBeVisible();
});
