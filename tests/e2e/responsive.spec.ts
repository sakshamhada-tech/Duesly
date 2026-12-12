import { test, expect, type Page } from "@playwright/test";
import { ensureBusiness, resetBusiness } from "./helpers/auth";

let memberUrl = "";
let planUrl = "";

test.beforeAll(async () => {
  await resetBusiness();
});

test.afterAll(async () => {
  await resetBusiness();
});

test.beforeEach(async ({ page }) => {
  await ensureBusiness(page);
  if (!memberUrl) {
    await page.goto("/members/new");
    await page.getByLabel("Name").fill("Priya Sharma");
    await page.getByLabel("Phone").fill("98765 43210");
    await page.getByRole("button", { name: "Add member" }).click();
    await page.waitForURL(/\/members\/[0-9a-f-]{36}$/);
    memberUrl = new URL(page.url()).pathname;
    await page.goto("/settings/plans");
    const href = await page.locator('a[href^="/settings/plans/"]:not([href$="/new"])').first().getAttribute("href");
    if (!href) throw new Error("No seeded plan link found on /settings/plans");
    planUrl = href;
  }
});

function pages(): string[] {
  return [
    "/home",
    "/remind",
    "/members",
    "/members/new",
    "/members/archived",
    memberUrl,
    `${memberUrl}/pay`,
    `${memberUrl}/edit`,
    "/attendance",
    "/settings",
    "/settings/plans",
    "/settings/plans/new",
    planUrl,
    "/settings/business",
    "/settings/reminders",
    "/settings/templates",
    "/settings/import",
  ];
}

async function settle(page: Page, path: string) {
  const response = await page.goto(path);
  await page.waitForLoadState("networkidle");
  // A 404, or a redirect to /login or /onboarding, would otherwise pass the layout checks silently.
  expect(response?.status(), `${path} status`).toBe(200);
  expect(new URL(page.url()).pathname, `${path} final path`).toBe(path);
  await expect(page.locator("main, h1").first(), `${path} rendered`).toBeVisible();
}

test("mobile: no horizontal scroll and tap targets are at least 44px", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile");
  const problems: string[] = [];
  let checked = 0;
  for (const path of pages()) {
    await settle(page, path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (overflow > 0) problems.push(`${path}: horizontal overflow ${overflow}px`);
    checked += await page.locator('button, nav a').count();

    const small = await page.evaluate(() => {
      const out: string[] = [];
      const sel = 'button, [role="button"], [role="tab"], a[role="button"], a[role="menuitem"], nav a, input[type="checkbox"], input[type="radio"], select';
      for (const el of document.querySelectorAll<HTMLElement>(sel)) {
        const r = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        if (r.width === 0 || r.height === 0 || style.visibility === "hidden" || style.display === "none") continue;
        // Radios/checkboxes are tapped through their label; measure the label.
        const target = el.matches('input[type="checkbox"], input[type="radio"]') ? (el.closest("label") ?? el) : el;
        const tr = target.getBoundingClientRect();
        if (tr.height < 43.5 || tr.width < 43.5) {
          out.push(`${el.tagName.toLowerCase()} "${(el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 30)}" ${Math.round(tr.width)}x${Math.round(tr.height)}`);
        }
      }
      return out;
    });
    for (const s of small) problems.push(`${path}: small target ${s}`);
  }
  expect(problems).toEqual([]);
  expect(checked).toBeGreaterThan(50); // guards against a vacuous pass
});

test("mobile: add button does not overlap the bottom tabs", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile");
  await settle(page, "/home");
  const fab = await page.getByRole("button", { name: "Add", exact: true }).boundingBox();
  const tabs = await page.locator('nav[aria-label="Main"]').last().boundingBox();
  expect(fab && tabs).toBeTruthy();
  expect(fab!.y + fab!.height).toBeLessThanOrEqual(tabs!.y);
});

test("desktop: sidebar visible, bottom tabs hidden, no horizontal scroll", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop");
  const problems: string[] = [];
  for (const path of pages()) {
    await settle(page, path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (overflow > 0) problems.push(`${path}: horizontal overflow ${overflow}px`);
  }
  expect(problems).toEqual([]);
  await settle(page, "/home");
  const navs = page.locator('nav[aria-label="Main"]');
  await expect(navs).toHaveCount(2);
  await expect(page.locator("aside")).toBeVisible();
  await expect(navs.first()).toBeVisible();
  await expect(navs.last()).toBeHidden();
});

test("Home: a long business name truncates without sideways scrolling", async ({ page }) => {
  const longName = "Shree Ganesh Fitness and Yoga Studio Pvt"; // 40 characters
  await resetBusiness();
  await ensureBusiness(page, longName);
  await page.goto("/home");
  await expect(page.getByRole("heading", { level: 1, name: longName })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

// Signed in with a business by beforeEach.
test("member page: a long single-word name wraps on a 320px phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/members/new");
  await page.getByLabel("Name").fill("Venkatasubramanianarayanaswamy");
  await page.getByLabel("Phone").fill("98765 43299");
  await page.getByRole("button", { name: "Add member" }).click();
  await page.waitForURL(/\/members\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1, name: "Venkatasubramanianarayanaswamy" })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
