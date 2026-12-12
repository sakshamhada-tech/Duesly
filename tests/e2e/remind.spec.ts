import { test, expect, type Page } from "@playwright/test";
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

test("Remind today lists due members, sends, and Home reflects it", async ({ page, context }) => {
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

  // Block real WhatsApp navigation and record what the app tried to open.
  const opened: string[] = [];
  await context.route("https://wa.me/**", async (route) => {
    opened.push(route.request().url());
    // 204 leaves the current page in place, like a handed-off app link would.
    await route.fulfill({ status: 204 });
  });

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
  expect(href).toBe(`https://wa.me/919876500001?text=${encodeURIComponent(expectedAsha)}`);
  const text = decodeURIComponent(href!.split("?text=")[1]);
  expect(text).toContain("₹1,600");
  expect(text).toContain("fitzone@okaxis");
  expect(text).toContain(formatDateIN(endAsha));

  await asha.getByRole("link", { name: "Send" }).click();
  await expect(asha).toContainText("Sent");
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
