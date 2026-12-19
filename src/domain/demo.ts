/**
 * Where to send a signed-in visitor who has no business. A demo (anonymous) visitor
 * whose demo was cleaned up goes back to sign-in: anonymous users never get a real business.
 */
export function noBusinessRedirect(isAnonymous: boolean): "/login?error=demoExpired" | "/onboarding" {
  return isAnonymous ? "/login?error=demoExpired" : "/onboarding";
}
