import { test, expect, type Page } from "@playwright/test";
import { ensureBusiness, resetBusiness } from "./helpers/auth";
import { addDays, formatDateIN, planEndDate, todayIST } from "../../src/domain/dates";

test.beforeEach(async ({ page }) => {
  await resetBusiness();
  await ensureBusiness(page);
});

test.afterAll(async () => {
  await resetBusiness();
});

async function openPay(page: Page): Promise<void> {
  await page.getByRole("link", { name: "Record payment" }).click();
  await page.waitForURL(/\/members\/[0-9a-f-]{36}\/pay$/);
}

/** Make Monthly cost ₹1,600 and add Priya; leaves the page on her detail screen. */
async function setUpPriya(page: Page): Promise<string> {
  await page.goto("/settings/plans");
  await page.getByRole("listitem").filter({ hasText: "Monthly" }).first().getByRole("link", { name: "Edit" }).click();
  await page.getByLabel("Price (₹)").fill("1600");
  await page.getByRole("button", { name: "Save plan" }).click();
  await expect(page).toHaveURL(/\/settings\/plans$/);

  await page.goto("/members/new");
  await page.getByLabel("Name").fill("Priya Sharma");
  await page.getByLabel("Phone").fill("98765 43210");
  await page.getByRole("button", { name: "Add member" }).click();
  await page.waitForURL(/\/members\/[0-9a-f-]{36}$/);
  return page.url();
}

test("record payment, renew early, and double-click saves once", async ({ page }) => {
  const today = todayIST();
  const firstEnd = planEndDate(today, 1, "month");
  const detailUrl = await setUpPriya(page);

  await openPay(page);
  await expect(page.getByRole("combobox", { name: /^Plan/ }).locator("option:checked")).toHaveText(/^Monthly/);
  await expect(page.getByLabel("Amount (₹)")).toHaveValue("1600");
  await expect(page.getByLabel("Start date")).toHaveValue(today);
  await page.getByRole("button", { name: "Save payment" }).click();
  await page.waitForURL(detailUrl);
  await expect(page.getByTestId("member-status")).toContainText("Active");
  await expect(page.getByTestId("member-status")).toContainText(`Ends ${formatDateIN(firstEnd)}`);
  await expect(page.getByTestId("payment-item")).toHaveCount(1);
  await expect(page.getByTestId("payment-item")).toContainText("₹1,600");

  // Renew early: start defaults to the day after the current period ends.
  await openPay(page);
  await expect(page.getByLabel("Start date")).toHaveValue(addDays(firstEnd, 1));
  await page.getByRole("button", { name: "Save payment" }).click();
  await page.waitForURL(detailUrl);
  await expect(page.getByTestId("member-status")).toContainText("Renewed");
  await expect(page.getByTestId("payment-item")).toHaveCount(2);

  // Double-click Save on slow network: exactly one new payment.
  await openPay(page);
  await expect(page.getByLabel("Start date")).toBeVisible();
  await page.route("**/members/**", async (route) => {
    if (route.request().method() === "POST") await new Promise((r) => setTimeout(r, 1000));
    await route.continue();
  });
  await page.getByRole("button", { name: "Save payment" }).dblclick();
  await page.waitForURL(detailUrl);
  await expect(page.getByTestId("payment-item")).toHaveCount(3);
  await page.unroute("**/members/**");
  await page.reload();
  await expect(page.getByTestId("payment-item")).toHaveCount(3);
});

test("void a payment and also cancel its period", async ({ page }) => {
  const detailUrl = await setUpPriya(page);
  await openPay(page);
  await page.getByRole("button", { name: "Save payment" }).click();
  await page.waitForURL(detailUrl);
  await expect(page.getByTestId("member-status")).toContainText("Active");

  await page.getByTestId("payment-item").first().getByRole("button", { name: "Void" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Also cancel the membership period it created?")).toBeChecked();
  await dialog.getByLabel("Reason (optional)").fill("Wrong member");
  await dialog.getByRole("button", { name: "Void payment" }).click();

  await expect(page.getByTestId("member-status")).toContainText("No plan");
  const item = page.getByTestId("payment-item").first();
  await expect(item).toContainText("Voided");
  await expect(item).toContainText("Wrong member");
  await expect(page.getByTestId("subscription-item").first()).toContainText("Cancelled");
});

test("edit a subscription's end date", async ({ page }) => {
  const today = todayIST();
  const detailUrl = await setUpPriya(page);
  await openPay(page);
  await page.getByRole("button", { name: "Save payment" }).click();
  await page.waitForURL(detailUrl);

  const newEnd = addDays(today, 40);
  await page.getByTestId("subscription-item").first().getByRole("button", { name: "Edit period" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("End date").fill(newEnd);
  await dialog.getByRole("button", { name: "Save changes" }).click();

  await expect(page.getByTestId("member-status")).toContainText(`Ends ${formatDateIN(newEnd)}`);
  await expect(page.getByTestId("audit-item").first()).toContainText(`Edited on ${formatDateIN(today)}`);
});
