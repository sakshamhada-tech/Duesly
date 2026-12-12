import { test, expect, type Page } from "@playwright/test";
import { signIn } from "./helpers/auth";

// Next.js also renders an empty role="alert" route announcer, so target the error box by its content.
const errorBox = (page: Page) => page.getByRole("alert").filter({ hasText: "Error code:" });

// The sign-in return page explains why a sign-in failed instead of a generic message.

test("missing code shows the no_code error code", async ({ page }) => {
  await page.goto("/auth/callback");
  await expect(page).toHaveURL(/\/login\?error=no_code$/);
  await expect(errorBox(page)).toContainText("Sign in did not work. Please try again.");
  await expect(errorBox(page)).toContainText("Error code: no_code");
});

test("a refusal from Google or Supabase shows the provider message", async ({ page }) => {
  await page.goto("/auth/callback?error=access_denied&error_description=User+cancelled");
  await expect(page).toHaveURL(/\/login\?error=provider$/);
  await expect(errorBox(page)).toContainText("Google sign-in was cancelled or refused");
});

test("a code without the browser's security cookie shows verifier_missing", async ({ page }) => {
  await page.goto("/auth/callback?code=00000000-0000-4000-8000-000000000000");
  await expect(page).toHaveURL(/\/login\?error=verifier_missing$/);
  await expect(errorBox(page)).toContainText("same browser it started in");
});

test("tokens in the address fragment are listed by name only and removed from the address bar", async ({ page }) => {
  await page.goto("/login?error=no_code#access_token=secret-value&refresh_token=other");
  await expect(errorBox(page)).toContainText("Error code: no_code · access_token,refresh_token");
  await expect(errorBox(page)).not.toContainText("secret-value");
  await expect.poll(() => page.evaluate(() => window.location.hash)).toBe("");
});

test("the session cookie is HttpOnly, so page scripts cannot read it", async ({ page, context }) => {
  await signIn(page);
  const session = (await context.cookies()).filter((c) => /^sb-.+-auth-token(\.\d+)?$/.test(c.name));
  expect(session.length).toBeGreaterThan(0);
  for (const c of session) {
    expect(c.httpOnly).toBe(true);
    expect(c.sameSite).toBe("Lax");
  }
  expect(await page.evaluate(() => document.cookie)).not.toContain("auth-token");
});

test("pages send the security headers and a per-request nonce CSP", async ({ request }) => {
  const a = await request.get("/login");
  const b = await request.get("/login");
  const csp = a.headers()["content-security-policy"];
  expect(csp).toMatch(/script-src 'self' 'nonce-[^']+' 'strict-dynamic'/);
  expect(csp).toContain("frame-ancestors 'none'");
  expect(b.headers()["content-security-policy"]).not.toBe(csp);
  expect(a.headers()["x-frame-options"]).toBe("DENY");
  expect(a.headers()["x-content-type-options"]).toBe("nosniff");
  expect(a.headers()["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(a.headers()["x-powered-by"]).toBeUndefined();
});
