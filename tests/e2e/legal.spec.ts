import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { execSync } from "node:child_process";
import { E2E_PASSWORD, ensureBusiness, tickAgree } from "./helpers/auth";

const NEW_EMAIL = "e2e-agree@duesly.test";

/** A signed-up user who has not agreed to the Terms yet (any earlier agreement is removed). */
async function userWithoutAgreement(): Promise<void> {
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
  const { error } = await supabase.auth.signInWithPassword({ email: NEW_EMAIL, password: E2E_PASSWORD });
  if (error) await supabase.auth.signUp({ email: NEW_EMAIL, password: E2E_PASSWORD });
  execSync(
    `npx supabase db query "delete from public.terms_acceptances where user_id = (select id from auth.users where email = '${NEW_EMAIL}')"`,
    { stdio: "ignore" },
  );
}

test("sign-in buttons stay off until the Terms box is ticked", async ({ page }) => {
  await page.goto("/login");
  const box = page.getByRole("checkbox", { name: /I have read and agree/ }).filter({ visible: true });
  await expect(box).not.toBeChecked();
  const google = page.getByRole("button", { name: "Continue with Google" }).filter({ visible: true });
  const demo = page.getByRole("button", { name: /Try a demo|Checking/ }).filter({ visible: true });
  await expect(google).toBeDisabled();
  await expect(demo).toBeDisabled();
  await expect(page.getByText("Tick the box above to continue.").filter({ visible: true })).toBeVisible();
  await tickAgree(page);
  await expect(google).toBeEnabled();
  await box.uncheck();
  await expect(google).toBeDisabled();
});

test("a demo started after ticking is recorded and goes straight in", async ({ page }) => {
  await page.goto("/login");
  await tickAgree(page);
  await page.getByRole("button", { name: "Try a demo, no sign-in" }).click();
  await page.waitForURL(/\/home$/);
  await page.goto("/members");
  await expect(page).toHaveURL(/\/members$/); // not sent to /agree
});

test("an account that hasn't agreed must agree before using the app", async ({ page }) => {
  await userWithoutAgreement();
  await page.goto("/login");
  await page.getByLabel("Email").fill(NEW_EMAIL);
  await page.getByLabel("Password").fill(E2E_PASSWORD);
  await page.getByRole("button", { name: "Dev sign in" }).click();
  await page.waitForURL(/\/agree\?next=/);
  await page.goto("/members");
  await expect(page).toHaveURL(/\/agree\?next=/); // no way round it
  await page.goto("/onboarding");
  await expect(page).toHaveURL(/\/agree\?next=%2Fonboarding/);

  // The server refuses even if the browser's "required" check is bypassed.
  await page.getByRole("checkbox", { name: /I have read and agree/ }).evaluate((el) => el.removeAttribute("required"));
  await page.getByRole("button", { name: "Agree and continue" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Tick the box" })).toHaveText("Tick the box to agree before continuing.");

  await page.getByRole("checkbox", { name: /I have read and agree/ }).check();
  await page.getByRole("button", { name: "Agree and continue" }).click();
  await page.waitForURL(/\/onboarding$/);
  const recorded = execSync(
    `npx supabase db query --output csv "select count(*) from public.terms_acceptances where user_id = (select id from auth.users where email = '${NEW_EMAIL}')"`,
  ).toString();
  expect(recorded).toMatch(/\b1\b/);
});

test("the Terms and Privacy pages lead back to where they were opened from", async ({ page }) => {
  await ensureBusiness(page);
  await page.goto("/settings");
  await page.getByRole("link", { name: "Privacy" }).click();
  await expect(page.getByRole("heading", { name: "Privacy Policy" })).toBeVisible();
  await page.getByRole("link", { name: "← Settings" }).click();
  await expect(page).toHaveURL(/\/settings$/);
  await page.getByRole("link", { name: "Terms" }).click();
  await expect(page.getByRole("heading", { name: "Terms of Use" })).toBeVisible();
  await page.getByRole("link", { name: "← Settings" }).click();
  await expect(page).toHaveURL(/\/settings$/);

  await page.goto("/terms?from=agree");
  await expect(page.getByRole("link", { name: "← Back" })).toHaveAttribute("href", "/agree");
  await page.goto("/terms?from=https://evil.example");
  await expect(page.getByRole("link", { name: "← Duesly" })).toHaveAttribute("href", "/");
});
