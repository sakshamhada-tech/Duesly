/**
 * Where to send a signed-in visitor who has no business. A demo (anonymous) visitor
 * whose demo was cleaned up has that sign-in ended, then sees sign-in (/demo/expired):
 * anonymous users never get a real business.
 */
export function noBusinessRedirect(isAnonymous: boolean): "/demo/expired" | "/onboarding" {
  return isAnonymous ? "/demo/expired" : "/onboarding";
}

/** Arguments for Supabase's anonymous sign-in: the CAPTCHA answer when CAPTCHA is set up. */
export function anonymousSignInArgs(captchaToken: string | null): { options: { captchaToken: string } } | undefined {
  return captchaToken ? { options: { captchaToken } } : undefined;
}
