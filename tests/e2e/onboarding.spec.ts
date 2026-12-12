import { test, expect } from "@playwright/test";
import { resetBusiness, signIn } from "./helpers/auth";

test.afterAll(async () => {
  // Leave the shared local database clean for other suites.
  await resetBusiness();
});

test("a new owner sets up a gym and lands on home", async ({ page }) => {
  await resetBusiness();
  await signIn(page);
  await expect(page).toHaveURL(/\/onboarding/);

  // Step 1: name and type
  await page.getByLabel("Business name").fill("FitZone");
  await page.getByRole("radio", { name: "Gym" }).check();
  await page.getByRole("button", { name: "Continue" }).click();

  // Step 2: preset plans, edit Monthly to 1600
  await expect(page.getByLabel("Monthly price", { exact: true })).toHaveValue("1500");
  await expect(page.getByLabel("Quarterly price", { exact: true })).toHaveValue("4000");
  await expect(page.getByLabel("Half-yearly price", { exact: true })).toHaveValue("7500");
  await expect(page.getByLabel("Yearly price", { exact: true })).toHaveValue("13000");
  await page.getByLabel("Monthly price", { exact: true }).fill("1600");
  await page.getByRole("button", { name: "Continue" }).click();

  // Step 3: UPI
  await page.getByLabel("UPI ID").fill("fitzone@okaxis");
  await page.getByRole("button", { name: "Continue" }).click();

  // Step 4: skip adding members
  await page.getByRole("button", { name: "Skip for now" }).click();

  await expect(page).toHaveURL(/\/home/);
  await expect(page.getByRole("heading", { level: 1, name: "FitZone" })).toBeVisible();
  await expect(page.getByRole("banner")).toContainText("LekkaLoop");

  await page.reload();
  await expect(page).toHaveURL(/\/home/);
  await expect(page.getByRole("heading", { level: 1, name: "FitZone" })).toBeVisible();
  await expect(page.getByRole("banner")).toContainText("LekkaLoop");
});

test("logged-out visit to /home goes to /login", async ({ page }) => {
  await page.goto("/home");
  await expect(page).toHaveURL(/\/login/);
});
