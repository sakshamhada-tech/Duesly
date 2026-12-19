import { test, expect, type Page } from "@playwright/test";
import { ensureBusiness, resetBusiness } from "./helpers/auth";

test.beforeEach(async ({ page }) => {
  await resetBusiness();
  await ensureBusiness(page);
});

test.afterAll(async () => {
  await resetBusiness();
});

async function fillRow(page: Page, n: number, name: string, phone: string): Promise<void> {
  await page.getByLabel(`Name, row ${n}`).fill(name);
  await page.getByLabel(`Phone, row ${n}`).fill(phone);
}

test("quick add saves good rows and keeps a bad one with its problem", async ({ page }) => {
  await page.goto("/members");
  await page.getByRole("link", { name: "Quick add" }).first().click();
  await page.waitForURL(/\/members\/quick-add$/);

  await fillRow(page, 1, "Asha Rao", "9876500101");
  await fillRow(page, 2, "Bala Iyer", "12345");
  await fillRow(page, 3, "Chitra Nair", "9876500103");
  await expect(page.getByText("Phone number is not a valid Indian mobile")).toBeVisible();

  await page.getByRole("button", { name: "Save 2 members" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Saved 2 members" })).toBeVisible();
  await expect(page.getByLabel("Name, row 1")).toHaveValue("Bala Iyer");

  await page.goto("/members");
  await expect(page.getByRole("link", { name: /Asha Rao/ }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /Chitra Nair/ }).first()).toBeVisible();
});

test("enter moves to the next field and adds a row after the last", async ({ page }) => {
  await page.goto("/members/quick-add");
  const rowsBefore = await page.getByLabel(/^Name, row \d+$/).count();
  await page.getByLabel(`Name, row ${rowsBefore}`).fill("Last Person");
  await page.getByLabel(`Name, row ${rowsBefore}`).press("Enter");
  await expect(page.getByLabel(`Phone, row ${rowsBefore}`)).toBeFocused();
  await page.getByLabel(`Phone, row ${rowsBefore}`).press("Enter");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await expect(page.getByLabel(`Name, row ${rowsBefore + 1}`)).toBeFocused();
});
