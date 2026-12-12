import type { ISODate, MessageTemplates, Plan, ReminderSettings, Subscription } from './types';
import { formatINR } from './money';
import { waNumber } from './phone';
import { formatDateIN } from './dates';

export interface TemplateVars {
  name: string;
  business: string;
  plan: string;
  endDate: ISODate;
  amountPaise: number;
  upi: string | null;
  classesLeft: number | null;
}

export function firstName(full: string): string {
  return full.trim().split(/\s+/)[0] ?? '';
}

export function reminderAmountPaise(plan: Plan | undefined, sub: Subscription): number {
  return plan && !plan.archivedAt ? plan.pricePaise : sub.pricePaise;
}

export function renderTemplate(tpl: string, v: TemplateVars): string {
  const src = v.upi === null ? tpl.replace(/\s*[—-]\s*UPI:\s*\{upi\}/g, '') : tpl;
  const values: Record<string, string> = {
    name: v.name,
    business: v.business,
    plan: v.plan,
    end_date: formatDateIN(v.endDate),
    amount: formatINR(v.amountPaise).replace('₹', ''),
    upi: v.upi ?? '',
    classes_left: v.classesLeft === null ? '' : String(v.classesLeft),
  };
  return src.replace(/\{(\w+)\}/g, (m, key: string) =>
    Object.prototype.hasOwnProperty.call(values, key) ? values[key] : m,
  );
}

export function whatsappUrl(e164: string, text: string): string {
  return `https://wa.me/${waNumber(e164)}?text=${encodeURIComponent(text)}`;
}

export const DEFAULT_TEMPLATES: MessageTemplates = {
  expiring: 'Hi {name}, your {plan} membership at {business} ends on {end_date}. Renew for ₹{amount} — UPI: {upi}. Thank you! 🙏',
  overdue: 'Hi {name}, your {plan} membership at {business} ended on {end_date}. Renew for ₹{amount} to continue — UPI: {upi}. Thank you! 🙏',
  lowClasses: 'Hi {name}, you have {classes_left} classes left in your {plan} at {business}. Renew for ₹{amount} — UPI: {upi}. Thank you! 🙏',
};

export const DEFAULT_REMINDERS: ReminderSettings = {
  remindDaysBefore: 3,
  overdueReminderDays: [0, 3, 7],
  lapseAfterDays: 7,
  lowClassesThreshold: 2,
};
