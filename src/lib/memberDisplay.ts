import type { StatusResult } from "@/domain/status";
import { formatDateIN } from "@/domain/dates";
import type { T } from "@/i18n/translate";

/** "15 Dec" from an ISO date (day and month only), in the given language. */
export function shortDate(d: string, locale: string = "en"): string {
  if (locale === "en") return formatDateIN(d).slice(0, 6);
  const [y, m, day] = d.split("-").map(Number);
  return new Intl.DateTimeFormat(`${locale}-IN`, { day: "numeric", month: "short" }).format(new Date(y, m - 1, day, 12));
}

export function planName(s: StatusResult): string {
  return s.inEffect?.planName ?? "—";
}

/** "ends 15 Dec", "3 classes left", or "" when there is no plan. */
export function endsText(s: StatusResult, t: T, locale: string): string {
  const sub = s.inEffect;
  if (!sub) return "";
  if (s.classesLeft !== null) return t("plan.classesLeft", { count: Math.max(s.classesLeft, 0) });
  return t("plan.endsOn", { date: shortDate(sub.endDate, locale) });
}

/** "15 Dec", "3 classes left", or "" — the table column without the word "ends". */
export function endsShort(s: StatusResult, t: T, locale: string): string {
  const sub = s.inEffect;
  if (!sub) return "";
  if (s.classesLeft !== null) return t("plan.classesLeft", { count: Math.max(s.classesLeft, 0) });
  return shortDate(sub.endDate, locale);
}

export function formatPhone(e164: string | null): string {
  if (!e164) return "—";
  const m = /^\+91(\d{5})(\d{5})$/.exec(e164);
  return m ? `+91 ${m[1]} ${m[2]}` : e164;
}

/** The name `erase_member` leaves behind. */
export const ERASED_MEMBER_NAME = "Erased member";
