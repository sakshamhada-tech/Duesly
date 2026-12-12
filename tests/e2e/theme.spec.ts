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

test.describe("theme toggle and Appearance", () => {
  test.beforeEach(async ({ page }) => {
    await ensureBusiness(page);
  });

  const toggle = (page: Page) => page.getByRole("switch", { name: "Dark theme" });
  const htmlIsDark = (page: Page) => page.evaluate(() => document.documentElement.classList.contains("dark"));

  test("the switch turns dark on, is remembered, and survives navigation", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/home");
    await expect(toggle(page)).toHaveAttribute("aria-checked", "false");
    await toggle(page).click();
    await expect(toggle(page)).toHaveAttribute("aria-checked", "true");
    expect(await htmlIsDark(page)).toBe(true);
    expect(await page.evaluate(() => localStorage.getItem("lekkaloop-theme"))).toBe("dark");

    await page.reload();
    await expect(toggle(page)).toHaveAttribute("aria-checked", "true");
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Members" }).filter({ visible: true }).click();
    await page.waitForURL(/\/members$/);
    expect(await htmlIsDark(page)).toBe(true);
  });

  test("System follows the device live; an explicit choice ignores it", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/settings");
    const appearance = page.getByRole("radiogroup", { name: "Appearance" });
    await appearance.getByRole("radio", { name: "System" }).click();
    await expect(appearance.getByRole("radio", { name: "System" })).toHaveAttribute("aria-checked", "true");
    await page.emulateMedia({ colorScheme: "dark" });
    await expect.poll(() => htmlIsDark(page)).toBe(true);

    await appearance.getByRole("radio", { name: "Light" }).click();
    await expect.poll(() => htmlIsDark(page)).toBe(false);
    await page.emulateMedia({ colorScheme: "dark" });
    await page.waitForTimeout(200);
    expect(await htmlIsDark(page)).toBe(false);
  });

  test("reduced motion switches instantly, with no circle animation", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    await page.goto("/home");
    await toggle(page).click();
    expect(await htmlIsDark(page)).toBe(true);
    const clipAnimations = await page.evaluate(
      () =>
        document
          .getAnimations()
          .filter((a) => a instanceof CSSAnimation === false && JSON.stringify((a.effect as KeyframeEffect)?.getKeyframes?.() ?? []).includes("clip")).length,
    );
    expect(clipAnimations).toBe(0);
  });

  test("blocked storage doesn't break the page or the switch", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.emulateMedia({ colorScheme: "light" });
    await page.addInitScript(() => {
      Storage.prototype.getItem = () => {
        throw new Error("blocked");
      };
      Storage.prototype.setItem = () => {
        throw new Error("blocked");
      };
    });
    await page.goto("/home");
    await toggle(page).click();
    await expect(toggle(page)).toHaveAttribute("aria-checked", "true");
    expect(errors).toEqual([]);
  });

  test("the switch works from the keyboard", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/home");
    await toggle(page).focus();
    await page.keyboard.press("Space");
    await expect(toggle(page)).toHaveAttribute("aria-checked", "true");
  });
});

test.describe("every screen is themed", () => {
  test("in dark mode, form fields sit on the card surface and no fixed palette colours remain", async ({ page }) => {
    await ensureBusiness(page);
    await page.addInitScript(() => localStorage.setItem("lekkaloop-theme", "dark"));
    for (const path of ["/settings/business", "/settings/reminders", "/members/new", "/attendance", "/settings/import"]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const offSurface = await page
        .locator("input:visible:not([type=checkbox]):not([type=radio]):not([type=file]), select:visible, textarea:visible")
        .evaluateAll((els) => els.map((e) => getComputedStyle(e).backgroundColor).filter((c) => c !== "rgb(21, 26, 43)"));
      expect(offSurface, `${path} fields not on the card surface`).toEqual([]);
      await expect(page.locator(".text-green-800, .text-green-700, .text-red-700, .text-amber-800, [class*='bg-zinc-']"), path).toHaveCount(0);
    }
  });

  test("settings rows are cards, not outlined boxes", async ({ page }) => {
    await ensureBusiness(page);
    await page.goto("/settings");
    const row = page.getByRole("link", { name: "Business & UPI" });
    await expect(row).toHaveCSS("border-top-width", "0px");
  });
});

test.describe("no flash while the page hydrates", () => {
  test("a dark device never sees <html> lose its dark class on a signed-in page", async ({ page }) => {
    await ensureBusiness(page);
    await page.emulateMedia({ colorScheme: "dark" });
    await page.addInitScript(() => {
      const flips: string[] = [];
      (window as unknown as { __flips: string[] }).__flips = flips;
      // Watch the whole document: at this point the parser may not have created the final <html> yet.
      new MutationObserver((records) => {
        for (const r of records) {
          const el = r.target as HTMLElement;
          if (el !== document.documentElement) continue;
          if (r.oldValue?.split(" ").includes("dark") && !el.classList.contains("dark")) flips.push(el.className);
        }
      }).observe(document, { attributes: true, attributeFilter: ["class"], attributeOldValue: true, subtree: true });
    });
    await page.goto("/home");
    await expect(page.getByRole("switch", { name: "Dark theme" })).toHaveAttribute("aria-checked", "true");
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => (window as unknown as { __flips: string[] }).__flips)).toEqual([]);

    // The watcher itself works: a real removal is recorded.
    const recorded = await page.evaluate(async () => {
      document.documentElement.classList.remove("dark");
      await new Promise((r) => setTimeout(r, 0));
      return (window as unknown as { __flips: string[] }).__flips.length;
    });
    expect(recorded).toBe(1);
  });
});
