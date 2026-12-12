import { test, expect } from "@playwright/test";
import { ensureBusiness, resetBusiness } from "./helpers/auth";

test.beforeEach(async ({ page }) => {
  // Every test starts from a fresh business so specs do not depend on run order.
  await resetBusiness();
  await ensureBusiness(page);
});

test.afterAll(async () => {
  await resetBusiness();
});

test("owner creates a class-pack plan", async ({ page }) => {
  await page.goto("/settings/plans");
  await page.getByRole("link", { name: "Add plan" }).click();
  await page.getByLabel("Plan name").fill("10-class pack");
  await page.getByRole("radio", { name: "Class pack" }).check();
  await page.getByLabel("Price (₹)").fill("2500");
  await page.getByLabel("Number of classes").fill("10");
  await page.getByLabel("Valid for (days)").fill("60");
  await page.getByRole("button", { name: "Save plan" }).click();
  await expect(page).toHaveURL(/\/settings\/plans$/);
  const item = page.getByRole("listitem").filter({ hasText: "10-class pack" });
  await expect(item).toContainText("₹2,500");
  await expect(item).toContainText("10 classes");
});

test("owner adds, finds, filters and archives a member", async ({ page }) => {
  await page.goto("/members/new");
  await page.getByLabel("Name").fill("Priya Sharma");
  await page.getByLabel("Phone").fill("98765 43210");
  await page.getByRole("button", { name: "Add member" }).click();
  await expect(page).toHaveURL(/\/members\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { name: "Priya Sharma" })).toBeVisible();
  await expect(page.getByTestId("member-status")).toContainText("No plan");
  const detailUrl = page.url();

  // Duplicate phone after normalisation
  await page.goto("/members/new");
  await page.getByLabel("Name").fill("Priya Two");
  await page.getByLabel("Phone").fill("+91 98765-43210");
  await page.getByRole("button", { name: "Add member" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("A member with this phone already exists");

  // Invalid phone
  await page.getByLabel("Phone").fill("12345");
  await page.getByRole("button", { name: "Add member" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("Please enter a valid 10-digit Indian mobile number");

  // Search by name and phone digits
  await page.goto("/members?q=priya");
  await expect(page.getByRole("link", { name: /Priya Sharma/ })).toBeVisible();
  await page.goto("/members?q=43210");
  await expect(page.getByRole("link", { name: /Priya Sharma/ })).toBeVisible();
  await page.goto("/members?q=nobody");
  await expect(page.getByRole("link", { name: /Priya Sharma/ })).toHaveCount(0);

  // Status filter chip
  await page.goto("/members");
  await page.getByRole("link", { name: "No plan", exact: true }).click();
  await expect(page).toHaveURL(/status=no_plan/);
  await expect(page.getByRole("link", { name: /Priya Sharma/ })).toBeVisible();

  // Archive
  await page.goto(detailUrl);
  await page.getByRole("button", { name: "Archive member" }).click();
  await page.getByRole("button", { name: "Yes, archive" }).click();
  await expect(page).toHaveURL(/\/members$/);
  await expect(page.getByRole("link", { name: /Priya Sharma/ })).toHaveCount(0);
});

test("members list is a table on desktop", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "desktop layout only");
  await page.goto("/members/new");
  await page.getByLabel("Name").fill("Priya Sharma");
  await page.getByLabel("Phone").fill("98765 43210");
  await page.getByRole("button", { name: "Add member" }).click();
  await page.waitForURL(/\/members\/[0-9a-f-]{36}$/);
  await page.goto("/members");
  for (const col of ["Name", "Phone", "Plan", "Ends", "Status"]) {
    await expect(page.getByRole("columnheader", { name: col })).toBeVisible();
  }
  await expect(page.getByRole("row", { name: /Priya Sharma/ })).toContainText("+91 98765 43210");
});

test("archived members can be opened read-only and restored; re-adding offers a restore link", async ({ page }) => {
  await page.goto("/members/new");
  await page.getByLabel("Name").fill("Priya Sharma");
  await page.getByLabel("Phone").fill("98765 43210");
  await page.getByRole("button", { name: "Add member" }).click();
  await expect(page).toHaveURL(/\/members\/[0-9a-f-]{36}$/);
  const detailUrl = page.url();
  await page.getByRole("button", { name: "Archive member" }).click();
  await page.getByRole("button", { name: "Yes, archive" }).click();
  await expect(page).toHaveURL(/\/members$/);

  // The archived list links to a read-only page.
  await page.goto("/members/archived");
  await page.getByRole("link", { name: "Priya Sharma" }).click();
  await expect(page).toHaveURL(detailUrl);
  await expect(page.getByTestId("archived-banner")).toContainText("Archived");
  await expect(page.getByRole("link", { name: "Record payment" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Mark attended" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "WhatsApp" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Archive member" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Erase member" })).toBeVisible();
  // App pages stream behind a loading screen, so a missing page keeps HTTP 200 but shows
  // the not-found screen and tells search engines not to index it (Next.js loading.md, "Status codes").
  await page.goto(`${detailUrl}/pay`);
  await expect(page.getByText("This page could not be found.")).toBeVisible();
  await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();

  // Adding the same phone again points to the archived member.
  await page.goto("/members/new");
  await page.getByLabel("Name").fill("Priya Again");
  await page.getByLabel("Phone").fill("+91 98765-43210");
  await page.getByRole("button", { name: "Add member" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("archived");
  await page.getByRole("link", { name: "Restore Priya Sharma" }).click();
  await expect(page).toHaveURL(detailUrl);

  await page.getByRole("button", { name: "Restore", exact: true }).click();
  await expect(page.getByRole("link", { name: "Record payment" })).toBeVisible();
  await expect(page.getByTestId("archived-banner")).toHaveCount(0);
  await page.goto("/members");
  await expect(page.getByRole("link", { name: /Priya Sharma/ })).toBeVisible();
});
