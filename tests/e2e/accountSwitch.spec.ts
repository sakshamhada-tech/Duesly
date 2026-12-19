import { test, expect, type BrowserContext, type Page } from "@playwright/test";
import { ensureBusiness, resetBusiness } from "./helpers/auth";

// One browser, two accounts: a tab left open on gym A must never write into gym B after the
// owner (or our team, entering members for several gyms) signs in to B in another tab.
const B_EMAIL = "e2e-b@duesly.test";
const STALE = "This page is from an account that is no longer signed in here. Reload the page.";

test.beforeEach(async () => {
  await resetBusiness();
  await resetBusiness(B_EMAIL);
});
test.afterAll(async () => {
  await resetBusiness();
  await resetBusiness(B_EMAIL);
});

/** In a second tab, sign out of A and sign in to B (with its own business). */
async function switchToB(context: BrowserContext, name = "Yoga B"): Promise<Page> {
  const tab = await context.newPage();
  await tab.goto("/settings");
  await tab.getByRole("button", { name: "Sign out" }).click();
  await tab.waitForURL((u) => u.pathname === "/");
  await ensureBusiness(tab, name, B_EMAIL);
  return tab;
}

test("a stale tab cannot add a member to the account signed in elsewhere", async ({ page, context }) => {
  await ensureBusiness(page);
  await page.goto("/members/new");
  const tabB = await switchToB(context);

  await page.getByLabel("Name").fill("Leaked Person");
  await page.getByLabel("Phone").fill("98765 11111");
  await page.getByRole("button", { name: "Add member" }).click();
  await expect(page.getByText(STALE)).toBeVisible();

  await tabB.goto("/members");
  await expect(tabB.getByText("Leaked Person")).toHaveCount(0);
});

test("a stale tab cannot change the UPI ID of the account signed in elsewhere", async ({ page, context }) => {
  await ensureBusiness(page);
  await page.goto("/settings/business");
  const tabB = await switchToB(context);

  await page.getByLabel(/UPI/).fill("gym-a@okaxis");
  await page.getByRole("button", { name: /Save/ }).click();
  await expect(page.getByText(STALE)).toBeVisible();

  await tabB.goto("/settings/business");
  await expect(tabB.getByLabel(/UPI/)).not.toHaveValue("gym-a@okaxis");
});

test("a stale Quick add tab cannot save members into the account signed in elsewhere", async ({ page, context }) => {
  await ensureBusiness(page);
  await page.goto("/members/quick-add");
  const tabB = await switchToB(context);

  await page.getByLabel("Name, row 1").fill("Leaked Quick");
  await page.getByLabel("Phone, row 1").fill("98765 22222");
  await page.getByRole("button", { name: /^Save/ }).click();
  await expect(page.getByText(STALE)).toBeVisible();

  await tabB.goto("/members");
  await expect(tabB.getByText("Leaked Quick")).toHaveCount(0);
});

test("coming back to a stale tab reloads it for the account now signed in", async ({ page, context }) => {
  await ensureBusiness(page);
  await page.goto("/home");
  await expect(page.getByRole("heading", { name: "FitZone" })).toBeVisible();
  await switchToB(context);

  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(page.getByRole("heading", { name: "Yoga B" })).toBeVisible();
});

test("a stale tab cannot delete the other account, even when both gyms have the same name", async ({ page, context }) => {
  await ensureBusiness(page);
  await page.goto("/settings");
  const tabB = await switchToB(context, "FitZone");

  const del = page.getByRole("button", { name: /Delete account/ });
  await del.evaluate((el) => el.scrollIntoView({ block: "center" }));
  const box = (await del.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(3300);
  await page.mouse.up();
  const dialog = page.getByRole("dialog", { name: "Delete account" });
  await dialog.getByLabel("Type your business name to confirm").fill("FitZone");
  await dialog.getByRole("button", { name: "Delete everything" }).click();
  await expect(dialog.getByText(STALE)).toBeVisible();

  await tabB.goto("/home");
  await expect(tabB.getByRole("heading", { name: "FitZone" })).toBeVisible();
});

test("deleting the account on one device signs out every other device", async ({ page, browser }) => {
  await ensureBusiness(page);
  const phone = await browser.newContext();
  const phoneTab = await phone.newPage();
  await ensureBusiness(phoneTab); // same account, second device
  await phoneTab.goto("/members");

  await page.goto("/settings");
  const del = page.getByRole("button", { name: /Delete account/ });
  await del.evaluate((el) => el.scrollIntoView({ block: "center" }));
  const box = (await del.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(3300);
  await page.mouse.up();
  const dialog = page.getByRole("dialog", { name: "Delete account" });
  await dialog.getByLabel("Type your business name to confirm").fill("FitZone");
  await dialog.getByRole("button", { name: "Delete everything" }).click();
  await page.waitForURL((u) => u.pathname === "/");

  await phoneTab.goto("/home");
  await expect(phoneTab).toHaveURL(/\/login/);
  await phone.close();
});
