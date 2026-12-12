import { test, expect, type Page } from "@playwright/test";
import { ensureBusiness, resetBusiness } from "./helpers/auth";
import { addDays, todayIST } from "../../src/domain/dates";

// Captures <html>'s class at the first DOMContentLoaded, i.e. before React hydrates or paints anything
// that could correct it later: proves the pre-paint script ran.
async function captureEarlyClass(page: Page) {
  await page.addInitScript(() => {
    document.addEventListener(
      "DOMContentLoaded",
      () => {
        (window as unknown as { __earlyClass: string }).__earlyClass = document.documentElement.className;
      },
      { once: true },
    );
  });
}
const earlyClass = (page: Page) => page.evaluate(() => (window as unknown as { __earlyClass: string }).__earlyClass);

test.describe("theme before first paint", () => {
  test("follows a dark device when nothing is stored", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await captureEarlyClass(page);
    await page.goto("/privacy");
    expect(await earlyClass(page)).toContain("dark");
  });

  test("a stored dark choice wins over a light device", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.addInitScript(() => localStorage.setItem("lekkaloop-theme", "dark"));
    await captureEarlyClass(page);
    await page.goto("/privacy");
    expect(await earlyClass(page)).toContain("dark");
  });

  test("light device with nothing stored gets the ivory light theme", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await captureEarlyClass(page);
    await page.goto("/privacy");
    expect(await earlyClass(page)).not.toContain("dark");
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bg).toBe("rgb(251, 248, 243)");
  });

  test("the theme script carries the CSP nonce and nothing is blocked", async ({ page }) => {
    const cspErrors: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error" && /Content Security Policy/i.test(m.text())) cspErrors.push(m.text());
    });
    await page.goto("/privacy");
    const scripts = await page.locator("head script[nonce]").evaluateAll((els) => els.map((e) => e.textContent ?? ""));
    expect(scripts.some((s) => s.includes("lekkaloop-theme"))).toBe(true);
    expect(cspErrors).toEqual([]);
  });
});

test.describe("themed surfaces", () => {
  test.afterAll(async () => {
    await resetBusiness();
  });

  test("status badges use the theme's status colours", async ({ page }) => {
    await resetBusiness();
    await ensureBusiness(page);
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/members/new");
    await page.getByLabel("Name").fill("Rahul Overdue");
    await page.getByLabel("Phone").fill("9876500001");
    await page.getByRole("button", { name: "Add member" }).click();
    await page.waitForURL(/\/members\/[0-9a-f-]{36}$/);
    await page.getByRole("link", { name: "Record payment" }).click();
    await page.waitForURL(/\/pay$/);
    await page.getByLabel("Start date").fill(addDays(todayIST(), -33));
    await page.getByRole("button", { name: "Save payment" }).click();
    await page.waitForURL(/\/members\/[0-9a-f-]{36}$/);

    await page.goto("/members");
    // The member's own badge (the list also has an "Overdue" filter); rows are links on phones, table rows on desktop.
    const badge = () =>
      page.locator("a:visible, tr:visible").filter({ hasText: "Rahul Overdue" }).getByText("Overdue", { exact: true }).first();
    await expect(badge()).toHaveCSS("color", "rgb(185, 28, 28)");

    await page.evaluate(() => localStorage.setItem("lekkaloop-theme", "dark"));
    await page.reload();
    await expect(badge()).toHaveCSS("color", "rgb(252, 165, 165)");
  });
});
