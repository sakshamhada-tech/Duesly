import { test, expect } from "@playwright/test";
import { ensureBusiness } from "./helpers/auth";

// Production CSP has no 'unsafe-inline' for styles, so server HTML must not carry style="…"
// attributes (the browser would drop them). Styles set from script after load are allowed.
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "desktop", "the HTML is the same on every screen size");
});

test("server-rendered pages carry no inline style attributes", async ({ page }) => {
  for (const path of ["/", "/login"]) {
    const html = await (await page.request.get(path)).text();
    expect(html, path).not.toMatch(/<[a-z][^>]*\sstyle="/i);
  }
  await ensureBusiness(page);
  for (const path of ["/home", "/members", "/remind", "/attendance", "/settings", "/members/quick-add"]) {
    const html = await (await page.request.get(path)).text();
    expect(html, path).not.toMatch(/<[a-z][^>]*\sstyle="/i);
  }
});
