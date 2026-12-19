import { test, expect, type BrowserContext, type Page } from "@playwright/test";
import { ensureBusiness, resetBusiness, setUpiId } from "./helpers/auth";
import { addDays, formatDateIN, planEndDate, todayIST } from "../../src/domain/dates";
import { DEFAULT_TEMPLATES, renderTemplate } from "../../src/domain/templates";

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

async function addMemberPaid(page: Page, name: string, phone: string, start: string): Promise<void> {
  await page.goto("/members/new");
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Phone").fill(phone);
  await page.getByRole("button", { name: "Add member" }).click();
  await page.waitForURL(/\/members\/[0-9a-f-]{36}$/);
  await page.getByRole("link", { name: "Record payment" }).click();
  await page.waitForURL(/\/pay$/);
  await page.getByLabel("Start date").fill(start);
  await page.getByRole("button", { name: "Save payment" }).click();
  await page.waitForURL(/\/members\/[0-9a-f-]{36}$/);
}

async function renew(page: Page): Promise<void> {
  await page.getByRole("link", { name: "Record payment" }).click();
  await page.waitForURL(/\/pay$/);
  await page.getByRole("button", { name: "Save payment" }).click();
  await page.waitForURL(/\/members\/[0-9a-f-]{36}$/);
}

async function seed(page: Page): Promise<{ endAsha: string }> {
  const today = todayIST();
  await page.goto("/settings/plans");
  await page.getByRole("listitem").filter({ hasText: "Monthly" }).first().getByRole("link", { name: "Edit" }).click();
  await page.getByLabel("Price (₹)").fill("1600");
  await page.getByRole("button", { name: "Save plan" }).click();
  await expect(page).toHaveURL(/\/settings\/plans$/);

  const endAsha = addDays(today, 2);
  const endBala = addDays(today, -3);
  await addMemberPaid(page, "Asha Rao", "98765 00001", startForEnd(endAsha));
  await addMemberPaid(page, "Bala Iyer", "98765 00002", startForEnd(endBala));
  await addMemberPaid(page, "Chitra Nair", "98765 00003", startForEnd(addDays(today, -20)));
  await addMemberPaid(page, "Dev Menon", "98765 00004", startForEnd(endAsha));
  await renew(page); // Dev has an upcoming renewal
  return { endAsha };
}

/** Stub WhatsApp and record every request. Desktop gets a real page (so a popup can be inspected); on mobile a 204 keeps the app page in place. */
async function stubWhatsApp(context: BrowserContext, projectName: string): Promise<string[]> {
  const opened: string[] = [];
  await context.route("https://api.whatsapp.com/**", async (route) => {
    opened.push(route.request().url());
    if (projectName === "desktop") await route.fulfill({ status: 200, contentType: "text/html", body: "<title>wa</title>ok" });
    else await route.fulfill({ status: 204 });
  });
  return opened;
}

test("Remind today lists due members, sends, and Home reflects it", async ({ page, context }, testInfo) => {
  const { endAsha } = await seed(page);
  const opened = await stubWhatsApp(context, testInfo.project.name);

  await page.goto("/remind", { waitUntil: "networkidle" });
  const rows = page.getByTestId("remind-row");
  await expect(rows).toHaveCount(2);
  await expect(page.getByText("Chitra Nair")).toHaveCount(0);
  await expect(page.getByText("Dev Menon")).toHaveCount(0);

  const asha = rows.filter({ hasText: "Asha Rao" });
  const bala = rows.filter({ hasText: "Bala Iyer" });
  await expect(asha).toContainText("Ends in 2 days");
  await expect(bala).toContainText("Overdue 3 days");

  const expectedAsha = renderTemplate(DEFAULT_TEMPLATES.expiring, {
    name: "Asha", business: "FitZone", plan: "Monthly", endDate: endAsha, amountPaise: 160000, upi: "fitzone@okaxis", classesLeft: null,
  });
  const href = await asha.getByRole("link", { name: "Send" }).getAttribute("href");
  expect(href).toBe(`https://api.whatsapp.com/send?phone=919876500001&text=${encodeURIComponent(expectedAsha)}`);
  const text = new URL(href!).searchParams.get("text")!;
  expect(text).toContain("₹1,600");
  expect(text).toContain("fitzone@okaxis");
  expect(text).toContain(formatDateIN(endAsha));

  const popupPromise = testInfo.project.name === "desktop" ? context.waitForEvent("page") : null;
  await asha.getByRole("link", { name: "Send" }).click();
  await expect(asha.getByRole("status")).toHaveText("Sent");
  await expect(asha.getByRole("link", { name: "Open again" })).toHaveAttribute("href", href!);
  if (popupPromise) {
    const popup = await popupPromise;
    // The tab opens blank first and is pointed at WhatsApp once the reminder is logged.
    await expect.poll(() => popup.url()).toBe(href);
  }
  await expect.poll(() => opened.length).toBe(1);
  expect(opened[0]).toBe(href);

  await page.goto("/remind");
  await expect(rows).toHaveCount(1);
  await expect(page.getByText("Asha Rao")).toHaveCount(0);

  await page.goto("/home");
  await expect(page.getByRole("link", { name: /Remind today\s*1/ })).toBeVisible();
  await expect(page.getByText("Collected this month")).toBeVisible();
  await expect(page.getByTestId("collected")).toContainText("₹8,000");
  await expect(page.getByTestId("collected")).toContainText("5 payments");
  await expect(page.getByRole("link", { name: /Due soon\s*1/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Overdue\s*1/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Active\s*1/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Lapsed\s*1/ })).toBeVisible();
});

test("a stale tab cannot re-send: shows Already sent and the overdue wording", async ({ page, context }, testInfo) => {
  await seed(page);
  const opened = await stubWhatsApp(context, testInfo.project.name);

  // A second tab loaded before the send (like a cached page restored by Back).
  const stale = await context.newPage();
  await stale.goto("/remind", { waitUntil: "networkidle" });
  await expect(stale.getByTestId("remind-row")).toHaveCount(2);

  await page.goto("/remind", { waitUntil: "networkidle" });
  await page.getByTestId("remind-row").filter({ hasText: "Bala Iyer" }).getByRole("link", { name: "Send" }).click();
  await expect(page.getByTestId("remind-row").filter({ hasText: "Bala Iyer" }).getByRole("status")).toHaveText("Sent");
  await expect.poll(() => opened.length).toBe(1);

  const row = stale.getByTestId("remind-row").filter({ hasText: "Bala Iyer" });
  await row.getByRole("link", { name: "Send" }).click();
  await expect(row.getByRole("status")).toHaveText("Already sent");
  await stale.waitForTimeout(500);
  expect(opened.length).toBe(1); // nothing was opened automatically

  const again = await row.getByRole("link", { name: "Send again" }).getAttribute("href");
  const msg = new URL(again!).searchParams.get("text")!;
  expect(msg).toContain("ended on"); // overdue template, not "ends on"
  expect(msg).not.toContain("ends on");
});

const greeting = (first: string) => `Hi ${first}, this is FitZone.`;
const waText = (href: string) => new URL(href).searchParams.get("text")!;

test("a member with an upcoming renewal gets the plain greeting from their page", async ({ page }) => {
  await seed(page); // Dev Menon has a renewal queued
  await page.goto("/members?q=Dev");
  await page.getByRole("link", { name: /Dev Menon/ }).click();
  await page.waitForURL(/\/members\/[0-9a-f-]{36}$/);
  const href = await page.getByRole("link", { name: "WhatsApp" }).getAttribute("href");
  expect(waText(href!)).toBe(greeting("Dev"));
});

test("a renewal that starts today while the old period runs counts as renewed", async ({ page, context }, testInfo) => {
  const opened = await stubWhatsApp(context, testInfo.project.name);
  const today = todayIST();
  const end = addDays(today, 2);
  await addMemberPaid(page, "Asha Rao", "98765 00001", startForEnd(end));
  await page.goto("/remind", { waitUntil: "networkidle" });
  await expect(page.getByTestId("remind-row")).toHaveCount(1);

  // A second tab still shows Asha as due.
  const stale = await context.newPage();
  await stale.goto("/remind", { waitUntil: "networkidle" });
  await expect(stale.getByTestId("remind-row")).toHaveCount(1);

  // Renew from today, which overlaps the running period: the form warns about it.
  await page.goto("/members?q=Asha");
  await page.getByRole("link", { name: /Asha Rao/ }).click();
  await page.waitForURL(/\/members\/[0-9a-f-]{36}$/);
  await page.getByRole("link", { name: "Record payment" }).click();
  await page.waitForURL(/\/pay$/);
  await expect(page.getByText("This overlaps the current period")).toHaveCount(0);
  await page.getByLabel("Start date").fill(today);
  await expect(page.getByText(`This overlaps the current period, which ends on ${formatDateIN(end)}.`)).toBeVisible();
  await page.getByRole("button", { name: "Save payment" }).click();
  await page.waitForURL(/\/members\/[0-9a-f-]{36}$/);

  await expect(page.getByTestId("member-status")).toContainText("Active");
  const href = await page.getByRole("link", { name: "WhatsApp" }).getAttribute("href");
  expect(waText(href!)).toBe(greeting("Asha"));
  await page.goto("/remind", { waitUntil: "networkidle" });
  await expect(page.getByTestId("remind-row")).toHaveCount(0);

  // The stale tab's Send finds nothing due: no auto-open, a plain note, and a greeting link only.
  const row = stale.getByTestId("remind-row");
  await row.getByRole("link", { name: "Send" }).click();
  await expect(row.getByRole("status")).toContainText("No reminder needed");
  await stale.waitForTimeout(500);
  expect(opened.length).toBe(0);
  const chat = await row.getByRole("link", { name: "Open chat" }).getAttribute("href");
  expect(waText(chat!)).toBe(greeting("Asha"));
});

test("a stale Remind page still logs the trigger that is actually due", async ({ page, context }, testInfo) => {
  const opened = await stubWhatsApp(context, testInfo.project.name);
  const today = todayIST();
  await addMemberPaid(page, "Asha Rao", "98765 00001", startForEnd(addDays(today, 2)));

  const stale = await context.newPage();
  await stale.goto("/remind", { waitUntil: "networkidle" });
  await expect(stale.getByTestId("remind-row").filter({ hasText: "Asha Rao" })).toContainText("Ends in 2 days");

  // Her period now ends today, so the due trigger changes from before_expiry to expiry_day.
  await page.goto("/members?q=Asha");
  await page.getByRole("link", { name: /Asha Rao/ }).click();
  await page.waitForURL(/\/members\/[0-9a-f-]{36}$/);
  await page.getByTestId("subscription-item").first().getByRole("button", { name: "Edit period" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("End date").fill(today);
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByTestId("member-status")).toContainText(`Ends ${formatDateIN(today)}`);

  const row = stale.getByTestId("remind-row").filter({ hasText: "Asha Rao" });
  await row.getByRole("link", { name: "Send" }).click();
  await expect(row.getByRole("status")).toHaveText("Sent");
  await expect.poll(() => opened.length).toBe(1);

  // It was logged (against the due trigger), so she is not offered again.
  await stale.goto("/remind", { waitUntil: "networkidle" });
  await expect(stale.getByTestId("remind-row")).toHaveCount(0);
});

test("Send all goes through every due member one tap at a time", async ({ page, context }, testInfo) => {
  await seed(page);
  const opened = await stubWhatsApp(context, testInfo.project.name);
  await page.goto("/remind", { waitUntil: "networkidle" });

  await page.getByRole("button", { name: "Send all (2)" }).click();
  const panel = page.getByRole("region", { name: "Send all" });
  await expect(panel).toContainText("1 of 2");
  const first = (await panel.getByRole("heading").textContent())!;
  expect(["Asha Rao", "Bala Iyer"]).toContain(first);
  await panel.getByRole("link", { name: `Send to ${first.split(" ")[0]}` }).click();
  await expect.poll(() => opened.length).toBe(1);

  // Back from WhatsApp: the next member is ready
  await expect(panel).toContainText("2 of 2");
  const second = (await panel.getByRole("heading").textContent())!;
  expect(second).not.toBe(first);
  await panel.getByRole("button", { name: "Skip" }).click();

  await expect(panel).toContainText("Done: 1 sent, 1 skipped");
  expect(opened).toHaveLength(1);
  await panel.getByRole("button", { name: "Close" }).click();
  await expect(panel).toBeHidden();
  // The sent member is off the list; the skipped one is still there
  await expect(page.getByTestId("remind-row")).toHaveCount(1);
  await expect(page.getByTestId("remind-row")).toContainText(second);
});

test("Send all picks up where it left off after the page reloads", async ({ page, context }, testInfo) => {
  await seed(page);
  await stubWhatsApp(context, testInfo.project.name);
  await page.goto("/remind", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Send all (2)" }).click();
  const panel = page.getByRole("region", { name: "Send all" });
  const first = (await panel.getByRole("heading").textContent())!;
  await panel.getByRole("link", { name: `Send to ${first.split(" ")[0]}` }).click();
  await expect(panel).toContainText("2 of 2");
  await page.reload({ waitUntil: "networkidle" });
  await expect(panel).toContainText("2 of 2");
  await expect(panel.getByRole("heading")).not.toHaveText(first);
});
