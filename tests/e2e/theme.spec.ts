import { test, expect, type Page } from "@playwright/test";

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
