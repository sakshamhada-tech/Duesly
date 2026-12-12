import type { StatusResult } from "@/domain/status";
import { formatDateIN } from "@/domain/dates";

/** "15 Dec" from an ISO date. */
export const shortDate = (d: string) => formatDateIN(d).slice(0, 6);

export function planName(s: StatusResult): string {
  return s.inEffect?.planName ?? "—";
}

/** "ends 15 Dec", "3 classes left", or "" when there is no plan. */
export function endsText(s: StatusResult): string {
  const sub = s.inEffect;
  if (!sub) return "";
  if (s.classesLeft !== null) {
    const n = Math.max(s.classesLeft, 0);
    return `${n} ${n === 1 ? "class" : "classes"} left`;
  }
  return `ends ${shortDate(sub.endDate)}`;
}

export function formatPhone(e164: string | null): string {
  if (!e164) return "—";
  const m = /^\+91(\d{5})(\d{5})$/.exec(e164);
  return m ? `+91 ${m[1]} ${m[2]}` : e164;
}

/** The name `erase_member` leaves behind. */
export const ERASED_MEMBER_NAME = "Erased member";
