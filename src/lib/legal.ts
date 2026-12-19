/**
 * The version of the Terms of Use and Privacy Policy now in force (the date they last changed).
 * Changing it asks everyone, existing owners included, to agree again before using the app.
 */
export const TERMS_VERSION = "2026-12-19";

/** Where "back" on the Terms and Privacy pages goes, from their ?from= value. */
export function legalBackLink(from: unknown): { href: string; label: "settings" | "back" | "home" } {
  if (from === "settings") return { href: "/settings", label: "settings" };
  if (from === "agree") return { href: "/agree", label: "back" };
  return { href: "/", label: "home" };
}

/** A same-site path to continue to after agreeing; anything else goes to Home. */
export function safeNextPath(next: unknown): string {
  return typeof next === "string" && /^\/(?![/\\])/.test(next) ? next : "/home";
}

/**
 * Who runs Duesly, as the Terms and Privacy Policy name them. Indian law (IT Rules 2011, the
 * Consumer Protection (E-Commerce) Rules 2020 and the DPDP Act 2023) expects a named operator and
 * a grievance contact. Values in [brackets] still need filling in: tests/domain/legal.test.ts fails
 * until they are.
 */
export const LEGAL = {
  operator: "[Your full legal name]",
  city: "[City], [State]",
  email: "[contact email]",
  grievanceOfficer: "[Name of the person who answers complaints]",
};
