import { expect, test } from "@playwright/test";
import { ensureBusiness, ensureUser, resetBusiness, signIn, E2E_EMAIL, E2E_PASSWORD } from "./helpers/auth";

// The language picker on sign-in, carried into the app, and changed again in Settings.
test.afterEach(async ({ context }) => {
  await context.clearCookies({ name: "lekkaloop-locale" });
});

test("pick Hindi on sign-in, it carries into the app, then switch to Kannada in Settings", async ({ page }) => {
  await ensureBusiness(page); // leaves the user with a business
  await page.context().clearCookies();
  await ensureUser();

  await page.goto("/login");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.getByLabel("Choose language").selectOption("hi");
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("नवीनीकरण");
  await expect(page.getByRole("button", { name: "Google से जारी रखें" })).toBeVisible();

  // Sign in through the development form, now in Hindi.
  await page.getByLabel("ईमेल").fill(E2E_EMAIL);
  await page.getByLabel("पासवर्ड").fill(E2E_PASSWORD);
  await page.getByRole("button", { name: "डेव साइन इन" }).click();
  await page.waitForURL(/\/home$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect(page.getByRole("link", { name: "सेटिंग्स" }).filter({ visible: true }).first()).toBeVisible();

  await page.goto("/settings");
  await page.getByRole("radio", { name: "ಕನ್ನಡ" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "kn");
  await expect(page.getByRole("radio", { name: "ಕನ್ನಡ" })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByRole("link", { name: "ಸೆಟ್ಟಿಂಗ್‌ಗಳು" }).filter({ visible: true }).first()).toBeVisible();

  // Remembered on the next visit.
  await page.goto("/home");
  await expect(page.locator("html")).toHaveAttribute("lang", "kn");
});

test("a browser set to Kannada gets Kannada on the first visit", async ({ browser }) => {
  const ctx = await browser.newContext({ locale: "kn-IN" });
  const page = await ctx.newPage();
  await page.goto("http://localhost:3000/login");
  await expect(page.locator("html")).toHaveAttribute("lang", "kn");
  await expect(page.getByRole("button", { name: "Google ಮೂಲಕ ಮುಂದುವರಿಯಿರಿ" })).toBeVisible();
  await ctx.close();
});

test("an unknown language value is ignored", async ({ page, context }) => {
  await context.addCookies([{ name: "lekkaloop-locale", value: "xx", url: "http://localhost:3000" }]);
  await page.goto("/login");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("the language can be changed during setup without losing what was typed", async ({ page }) => {
  await resetBusiness();
  await signIn(page);
  await expect(page).toHaveURL(/\/onboarding/);
  await page.getByLabel("Business name").fill("FitZone");

  await page.getByLabel("Choose language").selectOption("hi");
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect(page.getByRole("heading", { name: "अपने व्यवसाय के बारे में बताएँ" })).toBeVisible();
  await expect(page.getByLabel("व्यवसाय का नाम")).toHaveValue("FitZone");

  await page.getByRole("radio", { name: "जिम" }).check();
  await page.getByRole("button", { name: "आगे बढ़ें" }).click();
  await expect(page.getByRole("heading", { name: "आपके प्लान" })).toBeVisible();
  // The suggested plans follow the new language too.
  await expect(page.getByLabel("मासिक की कीमत", { exact: true })).toHaveValue("1500");
  await resetBusiness();
});
