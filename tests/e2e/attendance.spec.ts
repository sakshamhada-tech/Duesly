import { test, expect, type Page } from "@playwright/test";
import { ensureBusiness, resetBusiness } from "./helpers/auth";
import { addDays, formatDateIN, todayIST } from "../../src/domain/dates";

test.beforeEach(async ({ page }) => {
  await resetBusiness();
  await ensureBusiness(page);
});

test.afterAll(async () => {
  await resetBusiness();
});

async function addPack(page: Page, name: string, classes: number): Promise<void> {
  await page.goto("/settings/plans/new");
  await page.getByLabel("Plan name").fill(name);
  await page.getByRole("radio", { name: "Class pack" }).check();
  await page.getByLabel("Price (₹)").fill("2000");
  await page.getByLabel("Number of classes").fill(String(classes));
  await page.getByLabel("Valid for (days)").fill("60");
  await page.getByRole("button", { name: "Save plan" }).click();
  await expect(page).toHaveURL(/\/settings\/plans$/);
}

/** Adds Priya on the named plan and returns her detail URL. */
async function memberOnPlan(page: Page, planName: string, startOffset = 0): Promise<string> {
  await page.goto("/members/new");
  await page.getByLabel("Name").fill("Priya Sharma");
  await page.getByLabel("Phone").fill("98765 43210");
  await page.getByRole("button", { name: "Add member" }).click();
  await page.waitForURL(/\/members\/[0-9a-f-]{36}$/);
  const detailUrl = page.url();
  await page.getByRole("link", { name: "Record payment" }).click();
  await page.waitForURL(/\/pay$/);
  const plan = page.getByRole("combobox", { name: /^Plan/ });
  const value = await plan.locator("option", { hasText: planName }).first().getAttribute("value");
  await plan.selectOption(value!);
  await page.getByLabel("Amount (₹)").fill("2000");
  await page.getByLabel("Start date").fill(addDays(todayIST(), startOffset));
  await page.getByRole("button", { name: "Save payment" }).click();
  await page.waitForURL(detailUrl);
  return detailUrl;
}

const priyaRow = (page: Page) => page.getByRole("listitem").filter({ hasText: "Priya Sharma" });

test("mark, mark again, and undo attendance on a 10-class pack", async ({ page }) => {
  await addPack(page, "10-class pack", 10);
  const detailUrl = await memberOnPlan(page, "10-class pack");

  await page.goto("/attendance");
  await expect(priyaRow(page)).toContainText("10 classes left");
  await priyaRow(page).getByRole("button", { name: "Mark attended" }).click();
  await expect(priyaRow(page)).toContainText("9 classes left");
  await expect(priyaRow(page).getByRole("button", { name: /Marked/ })).toHaveAttribute("aria-pressed", "true");

  // Tapping Mark attended again on the member page changes nothing.
  await page.goto(detailUrl);
  await page.getByRole("button", { name: "Mark attended" }).click();
  await expect(page.getByText("Already marked today")).toBeVisible();
  await expect(page.getByTestId("member-status")).toContainText("9 of 10 classes left");

  // Undo from the checklist.
  await page.goto("/attendance");
  await priyaRow(page).getByRole("button", { name: /Marked/ }).click();
  await expect(priyaRow(page)).toContainText("10 classes left");
  await expect(priyaRow(page).getByRole("button", { name: "Mark attended" })).toBeVisible();
});

test("low classes shows Due soon and earlier days can be marked", async ({ page }) => {
  await addPack(page, "3-class pack", 3);
  await memberOnPlan(page, "3-class pack", -3);
  await page.goto("/attendance");
  await priyaRow(page).getByRole("button", { name: "Mark attended" }).click();
  await expect(priyaRow(page)).toContainText("2 classes left");
  await expect(priyaRow(page)).toContainText("Due soon");

  // Use the rest on earlier days, then today is blocked.
  const yesterday = addDays(todayIST(), -1);
  const dayBefore = addDays(todayIST(), -2);
  for (const day of [yesterday, dayBefore]) {
    await page.goto(`/attendance?date=${day}`);
    await priyaRow(page).getByRole("button", { name: "Mark attended" }).click();
    await expect(priyaRow(page).getByRole("button", { name: /Marked/ })).toBeVisible();
  }
});

test("a pack used up cannot be marked again", async ({ page }) => {
  await addPack(page, "1-class pack", 1);
  const detailUrl = await memberOnPlan(page, "1-class pack", -3);

  await page.goto(`/attendance?date=${addDays(todayIST(), -1)}`);
  await priyaRow(page).getByRole("button", { name: "Mark attended" }).click();
  await expect(priyaRow(page)).toContainText("0 classes left");

  await page.goto("/attendance");
  await priyaRow(page).getByRole("button", { name: "Mark attended" }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet).toContainText("Pack used up — Renew now?");
  await sheet.getByRole("link", { name: "Renew now" }).click();
  await expect(page).toHaveURL(new RegExp(`${detailUrl.replace(/^https?:\/\/[^/]+/, "")}/pay$`));
});

test("double tap marks once", async ({ page }) => {
  await addPack(page, "10-class pack", 10);
  await memberOnPlan(page, "10-class pack");
  await page.goto("/attendance");
  await page.route("**/attendance", async (route) => {
    if (route.request().method() === "POST") await new Promise((r) => setTimeout(r, 800));
    await route.continue();
  });
  await priyaRow(page).getByRole("button", { name: "Mark attended" }).dblclick();
  await expect(priyaRow(page)).toContainText("9 classes left");
  await page.unroute("**/attendance");
  await page.reload();
  await expect(priyaRow(page)).toContainText("9 classes left");
});

test("a renewed pack is never back-dated, but restarts when marked today", async ({ page }) => {
  const today = todayIST();
  await addPack(page, "1-class pack", 1);
  await addPack(page, "10-class pack", 10);
  const detailUrl = await memberOnPlan(page, "1-class pack", -5);
  await page.goto(`/attendance?date=${addDays(today, -1)}`);
  await priyaRow(page).getByRole("button", { name: "Mark attended" }).click();
  await expect(priyaRow(page)).toContainText("0 classes left");

  // Renew with a pack that starts in the future.
  const futureStart = addDays(today, 5);
  await page.goto(detailUrl);
  await page.getByRole("link", { name: "Record payment" }).click();
  const plan = page.getByRole("combobox", { name: /^Plan/ });
  await plan.selectOption((await plan.locator("option", { hasText: "10-class pack" }).first().getAttribute("value"))!);
  await page.getByLabel("Amount (₹)").fill("2000");
  await page.getByLabel("Start date").fill(futureStart);
  await page.getByRole("button", { name: "Save payment" }).click();
  await page.waitForURL(detailUrl);
  await expect(page.getByTestId("member-status")).toContainText(`from ${formatDateIN(futureStart)}`);

  // An earlier day is refused and the pack's start is untouched.
  await page.goto(`/attendance?date=${addDays(today, -2)}`);
  await priyaRow(page).getByRole("button", { name: "Mark attended" }).click();
  await expect(page.getByRole("dialog")).toContainText("This date is before the renewed pack starts. Mark it from today, or edit the pack's start date.");
  await page.goto(detailUrl);
  await expect(page.getByTestId("member-status")).toContainText(`from ${formatDateIN(futureStart)}`);

  // Today restarts it as before.
  await page.goto("/attendance");
  await priyaRow(page).getByRole("button", { name: "Mark attended" }).click();
  await expect(priyaRow(page)).toContainText("9 classes left");
  await page.goto(detailUrl);
  await expect(page.getByTestId("member-status")).toContainText("9 of 10 classes left");
});
