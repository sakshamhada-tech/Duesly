import { test, expect, type Page } from "@playwright/test";
import JSZip from "jszip";
import { ensureBusiness, resetBusiness, setUpiId, signIn } from "./helpers/auth";
import { addDays, planEndDate, todayIST } from "../../src/domain/dates";

/** The app's own status message, leaving out Next.js's development-only "Rendering…" indicator. */
const appStatus = (page: Page) => page.locator('[role="status"]:not([data-indicator-status])');

test.beforeEach(async ({ page }) => {
  await resetBusiness();
  await ensureBusiness(page);
  await setUpiId("fitzone@okaxis");
});

test.afterAll(async () => {
  await resetBusiness();
});

/** A start date whose Monthly end date is exactly `target`. */
function startForEnd(target: string): string {
  for (let off = 25; off <= 35; off++) {
    const s = addDays(target, -off);
    if (planEndDate(s, 1, "month") === target) return s;
  }
  throw new Error(`no start for ${target}`);
}

async function addMemberPaid(page: Page, name: string, phone: string, start: string): Promise<string> {
  await page.goto("/members/new");
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Phone").fill(phone);
  await page.getByRole("button", { name: "Add member" }).click();
  await page.waitForURL(/\/members\/[0-9a-f-]{36}$/);
  const url = page.url();
  await page.getByRole("link", { name: "Record payment" }).click();
  await page.waitForURL(/\/pay$/);
  await page.getByLabel("Start date").fill(start);
  await page.getByRole("button", { name: "Save payment" }).click();
  await page.waitForURL(/\/members\/[0-9a-f-]{36}$/);
  return url;
}

test("settings index lists everything", async ({ page }) => {
  await page.goto("/settings");
  for (const name of ["Business & UPI", "Plans", "Reminder rules", "Message templates", "Import members", "Export data"]) {
    await expect(page.getByRole("link", { name })).toBeVisible();
  }
  await expect(page.getByRole("button", { name: "Delete account" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
});

test("business form trims UPI, blank clears it", async ({ page }) => {
  await page.goto("/settings/business");
  await page.getByLabel("UPI ID").fill("  gym@okicici  ");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(appStatus(page)).toContainText("Saved");
  await page.reload();
  await expect(page.getByLabel("UPI ID")).toHaveValue("gym@okicici");
  await page.getByLabel("UPI ID").fill("   ");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(appStatus(page)).toContainText("Saved");
  await page.reload();
  await expect(page.getByLabel("UPI ID")).toHaveValue("");
});

test("changing a template updates the preview and the Remind today message", async ({ page }) => {
  const endAsha = addDays(todayIST(), 2);
  await addMemberPaid(page, "Asha Rao", "98765 00001", startForEnd(endAsha));

  await page.goto("/settings/templates");
  const box = page.getByLabel("Ending soon message");
  await box.fill("Namaste {name}! {plan} at {business} ends {end_date}. Pay ₹{amount} to {upi}.");
  await expect(page.getByTestId("preview-expiring")).toContainText("Namaste Priya! Monthly at FitZone ends");
  await expect(page.getByTestId("preview-expiring")).toContainText("fitzone@okaxis");
  await page.getByRole("button", { name: "Save templates" }).click();
  await expect(appStatus(page)).toContainText("Saved");

  await page.goto("/remind", { waitUntil: "networkidle" });
  const href = await page.getByTestId("remind-row").filter({ hasText: "Asha Rao" }).getByRole("link", { name: "Send" }).getAttribute("href");
  expect(decodeURIComponent(href!.split("?text=")[1])).toContain("Namaste Asha! Monthly at FitZone ends");

  // Reset to default restores the stock text; an empty template cannot be saved.
  await page.goto("/settings/templates");
  await page.getByTestId("reset-expiring").click();
  await expect(page.getByLabel("Ending soon message")).toHaveValue(/Hi \{name\}, your \{plan\} membership/);
  await page.getByLabel("Ending soon message").fill("   ");
  await page.getByRole("button", { name: "Save templates" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("template");
});

test("reminder rules: 5 days before brings a member in; invalid values show errors", async ({ page }) => {
  await addMemberPaid(page, "Esha Pillai", "98765 00005", startForEnd(addDays(todayIST(), 5)));
  await page.goto("/remind", { waitUntil: "networkidle" });
  await expect(page.getByText("Esha Pillai")).toHaveCount(0);

  await page.goto("/settings/reminders");
  await page.getByLabel("Remind this many days before").fill("5");
  await page.getByLabel("Remind after expiry on days").fill("7, 0, 3, 3");
  await page.getByRole("button", { name: "Save rules" }).click();
  await expect(appStatus(page)).toContainText("Saved");
  await page.reload();
  await expect(page.getByLabel("Remind after expiry on days")).toHaveValue("0, 3, 7");

  await page.goto("/remind", { waitUntil: "networkidle" });
  await expect(page.getByTestId("remind-row").filter({ hasText: "Esha Pillai" })).toBeVisible();

  await page.goto("/settings/reminders");
  await page.getByLabel("Treat as lapsed after (days)").fill("0");
  await page.getByRole("button", { name: "Save rules" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("lapsed");
  await page.getByLabel("Treat as lapsed after (days)").fill("7");
  await page.getByLabel("Remind after expiry on days").fill("1, x");
  await page.getByRole("button", { name: "Save rules" }).click();
  await expect(page.locator("main").getByRole("alert")).toBeVisible();
});

test("export downloads a zip with the five CSVs", async ({ page }) => {
  await addMemberPaid(page, "Priya Sharma", "98765 43210", todayIST());
  const res = await page.request.get("/settings/export");
  expect(res.status()).toBe(200);
  expect(res.headers()["cache-control"]).toContain("no-store");
  expect(res.headers()["content-disposition"]).toContain(`duesly-export-${todayIST()}.zip`);
  const zip = await JSZip.loadAsync(await res.body());
  expect(Object.keys(zip.files).sort()).toEqual(["attendance.csv", "members.csv", "payments.csv", "plans.csv", "subscriptions.csv"]);
  expect(await zip.file("members.csv")!.async("string")).toContain("Priya Sharma");
  const payments = await zip.file("payments.csv")!.async("string");
  expect(payments.charCodeAt(0)).toBe(0xfeff);
  expect(payments).toContain("amount_paise,amount_rupees");
  expect(payments).toContain("150000,1500.00");
  expect(await zip.file("plans.csv")!.async("string")).toContain("Monthly");
});

test("erase member anonymises them but keeps the collection total", async ({ page }) => {
  const url = await addMemberPaid(page, "Priya Sharma", "98765 43210", todayIST());
  await page.goto("/home");
  const before = (await page.getByTestId("collected").textContent()) ?? "";

  await page.goto(url);
  await page.getByRole("button", { name: "Erase member" }).click();
  const dialog = page.getByRole("dialog", { name: "Erase member" });
  const confirm = dialog.getByRole("button", { name: "Erase permanently" });
  await expect(confirm).toBeDisabled();
  await dialog.getByLabel("Type the member's name to confirm").fill("Priya Shar");
  await expect(confirm).toBeDisabled();
  await dialog.getByLabel("Type the member's name to confirm").fill("Priya Sharma");
  await confirm.click();

  await page.waitForURL(/\/members\/archived$/);
  await expect(page.getByText("Erased member")).toBeVisible();
  await expect(page.getByText("Priya Sharma")).toHaveCount(0);

  // An erased member opens read-only, with neither Restore nor Erase.
  await page.getByRole("link", { name: "Erased member" }).click();
  await expect(page.getByTestId("archived-banner")).toContainText("erased");
  await expect(page.getByRole("button", { name: "Restore", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Erase member" })).toHaveCount(0);

  await page.goto("/home");
  await expect(page.getByTestId("collected")).toHaveText(before);
});

test("delete account needs the business name, then returns to / and a fresh sign-in onboards", async ({ page }) => {
  await page.goto("/settings");
  await page.getByRole("button", { name: "Delete account" }).click();
  const dialog = page.getByRole("dialog", { name: "Delete account" });
  const confirm = dialog.getByRole("button", { name: "Delete everything" });
  await expect(confirm).toBeDisabled();
  await dialog.getByLabel("Type your business name to confirm").fill("fitzone");
  await expect(confirm).toBeDisabled();
  await dialog.getByLabel("Type your business name to confirm").fill("FitZone");
  await confirm.click();
  await page.waitForURL((u) => u.pathname === "/");
  await expect(page.getByRole("heading", { name: "Never miss a renewal again" })).toBeVisible();
  await signIn(page);
  await page.goto("/home");
  await expect(page).toHaveURL(/\/onboarding$/);
});

test("sign out returns to the landing page", async ({ page }) => {
  await page.goto("/settings");
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL((u) => u.pathname === "/");
  await page.goto("/home");
  await expect(page).toHaveURL(/\/login$/);
});

test("landing redirects signed-in owners to /home; visitors see the pitch", async ({ page, browser }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/home$/);

  const ctx = await browser.newContext();
  const visitor = await ctx.newPage();
  await visitor.goto("http://localhost:3000/");
  await expect(visitor.getByRole("heading", { name: "Never miss a renewal again" })).toBeVisible();
  await expect(visitor.getByRole("button", { name: "Continue with Google" })).toBeVisible();
  await expect(visitor.getByRole("link", { name: "Privacy" }).filter({ visible: true }).first()).toHaveAttribute("href", "/privacy");
  await expect(visitor.getByRole("link", { name: "Terms" }).filter({ visible: true }).first()).toHaveAttribute("href", "/terms");
  await visitor.goto("http://localhost:3000/privacy");
  await expect(visitor.getByText("privacy@duesly.example").first()).toBeVisible();
  await expect(visitor.getByText(/removes your business, all your member data/)).toBeVisible();
  await expect(visitor.getByText(/and your sign-in record \(your Google email and name\)/)).toBeVisible();
  await visitor.goto("http://localhost:3000/terms");
  await expect(visitor.getByRole("heading", { name: "Terms" })).toBeVisible();
  await ctx.close();
});
