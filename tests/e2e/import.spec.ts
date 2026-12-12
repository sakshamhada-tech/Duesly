import path from "node:path";
import { readFile } from "node:fs/promises";
import { test, expect, type Page } from "@playwright/test";
import { ensureBusiness, resetBusiness } from "./helpers/auth";

test.beforeEach(async ({ page }) => {
  await resetBusiness();
  await ensureBusiness(page);
});

test.afterAll(async () => {
  await resetBusiness();
});

async function addPack(page: Page): Promise<void> {
  await page.goto("/settings/plans");
  await page.getByRole("link", { name: "Add plan" }).click();
  await page.getByLabel("Plan name").fill("Twelve pack");
  await page.getByRole("radio", { name: "Class pack" }).check();
  await page.getByLabel("Price (₹)").fill("2500");
  await page.getByLabel("Number of classes").fill("12");
  await page.getByLabel("Valid for (days)").fill("60");
  await page.getByRole("button", { name: "Save plan" }).click();
  await expect(page).toHaveURL(/\/settings\/plans$/);
}

test("owner imports a CSV, fixes plan mapping, and downloads the problem rows", async ({ page }, testInfo) => {
  await addPack(page);
  await page.goto("/settings");
  await page.getByRole("link", { name: "Import members" }).click();
  await expect(page).toHaveURL(/\/settings\/import$/);

  await page.getByLabel("Choose a CSV file").setInputFiles(path.join(__dirname, "fixtures/members.csv"));

  // Columns are guessed from the headings
  await expect(page.getByLabel('What is "Name"?')).toHaveValue("name");
  await expect(page.getByLabel('What is "Phone"?')).toHaveValue("phone");
  await expect(page.getByLabel('What is "Plan"?')).toHaveValue("plan");
  await expect(page.getByLabel('What is "Start Date"?')).toHaveValue("start_date");
  await expect(page.getByLabel('What is "End Date"?')).toHaveValue("end_date");
  await expect(page.getByLabel('What is "Classes Left"?')).toHaveValue("classes_left");
  await page.getByRole("button", { name: "Continue" }).click();

  // Monthly is matched by name; the pack value is mapped by hand
  await expect(page.getByLabel('Plan for "Monthly"').locator("option:checked")).toHaveText("Monthly");
  await page.getByLabel('Plan for "12 class"').selectOption({ label: "Twelve pack" });
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page.getByTestId("preview-summary")).toHaveText("3 ready to import · 3 with problems");
  const problems = page.getByRole("list", { name: "Rows with problems" });
  // Spreadsheet row numbers: header is row 1
  await expect(problems.getByRole("listitem").filter({ hasText: "Row 4" })).toContainText("Duplicate phone");
  await expect(problems.getByRole("listitem").filter({ hasText: "Row 5" })).toContainText("not a valid Indian mobile");
  await expect(problems.getByRole("listitem").filter({ hasText: "Row 6" })).toContainText("Unknown date: 31/02/2099");

  // The preview computes end dates from the plan, same as the server will
  await expect(page.getByRole("list", { name: "Ready to import" })).toContainText("Priya Sharma · Monthly, ends 05 Jan 2099");
  await page.getByRole("button", { name: "Import 3 members" }).click();
  await expect(page.getByTestId("import-result")).toHaveText("Imported 3 members · 3 skipped");

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Download rows with problems (CSV)" }).click(),
  ]);
  const csv = await readFile(await download.path(), "utf8");
  expect(csv).toContain("Amit Duplicate");
  expect(csv).toContain("Duplicate phone");
  expect(csv).toContain("Bad Phone");
  expect(csv).not.toContain("Priya Sharma");

  await page.getByRole("link", { name: "View members" }).click();
  await expect(page).toHaveURL(/\/members$/);
  // Mobile lists links, desktop a table of rows
  const entry = (n: RegExp) => page.getByRole(testInfo.project.name === "desktop" ? "row" : "link", { name: n });
  // 05/01 is 5 January (day first), never 1 May
  await expect(entry(/Priya Sharma/)).toContainText("5 Jan");
  await expect(entry(/Rahul Verma/)).toContainText("15 Mar");
  await expect(entry(/Sana Pack/)).toContainText("5 classes left");
  await expect(entry(/Amit Duplicate|Bad Phone|Neha Baddate/)).toHaveCount(0);
});

test("owner imports pasted rows", async ({ page }) => {
  await page.goto("/settings/import");
  await page.getByLabel("Or paste rows from a spreadsheet").fill("Name\tMobile\nAsha Rao\t90000 00001\n");
  await page.getByRole("button", { name: "Use pasted rows" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByTestId("preview-summary")).toHaveText("1 ready to import · 0 with problems");
  await page.getByRole("button", { name: "Import 1 member" }).click();
  await expect(page.getByTestId("import-result")).toHaveText("Imported 1 member · 0 skipped");
  await page.goto("/members");
  await expect(page.getByRole("link", { name: /Asha Rao/ })).toBeVisible();
});

test("contacts picker appears only when the browser supports it", async ({ page }) => {
  await page.goto("/settings/import");
  await expect(page.getByRole("button", { name: "Use pasted rows" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Pick from contacts" })).toHaveCount(0);

  await page.addInitScript(() => {
    (window as unknown as { ContactsManager: unknown }).ContactsManager = function ContactsManager() {};
    Object.defineProperty(navigator, "contacts", {
      value: { select: async () => [{ name: ["Kiran Patel"], tel: ["98765 43277", "98765 43278"] }] },
    });
  });
  await page.goto("/settings/import");
  await page.getByRole("button", { name: "Pick from contacts" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByTestId("preview-summary")).toHaveText("1 ready to import · 0 with problems");
  await page.getByRole("button", { name: "Import 1 member" }).click();
  await expect(page.getByTestId("import-result")).toHaveText("Imported 1 member · 0 skipped");
});
