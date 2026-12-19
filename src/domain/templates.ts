import type { Locale } from '../i18n/config';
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

/** Fills a reminder template. `locale` sets how {end_date} is written (default English, "15 Dec 2026"). */
export function renderTemplate(tpl: string, v: TemplateVars, locale: Locale = 'en'): string {
  const src = v.upi === null ? tpl.replace(/\s*[—-]\s*UPI:\s*\{upi\}/g, '') : tpl;
  const values: Record<string, string> = {
    name: v.name,
    business: v.business,
    plan: v.plan,
    end_date: formatDateIN(v.endDate, locale),
    amount: formatINR(v.amountPaise).replace('₹', ''),
    upi: v.upi ?? '',
    classes_left: v.classesLeft === null ? '' : String(v.classesLeft),
  };
  return src.replace(/\{(\w+)\}/g, (m, key: string) =>
    Object.prototype.hasOwnProperty.call(values, key) ? values[key] : m,
  );
}

/**
 * A WhatsApp click-to-chat link. Without a number (demo), WhatsApp asks which chat to send to.
 * Goes straight to api.whatsapp.com/send: the wa.me short link redirects there and, on the way,
 * replaces every emoji with "�" (U+FFFD). Same app behaviour, emoji intact.
 */
export function whatsappUrl(e164: string | null, text: string): string {
  const phone = e164 ? `phone=${waNumber(e164)}&` : "";
  return `https://api.whatsapp.com/send?${phone}text=${encodeURIComponent(text)}`;
}

export const DEFAULT_TEMPLATES: MessageTemplates = {
  expiring: 'Hi {name}, your {plan} membership at {business} ends on {end_date}. Renew for ₹{amount} — UPI: {upi}. Thank you! 🙏',
  overdue: 'Hi {name}, your {plan} membership at {business} ended on {end_date}. Renew for ₹{amount} to continue — UPI: {upi}. Thank you! 🙏',
  lowClasses: 'Hi {name}, you have {classes_left} classes left in your {plan} at {business}. Renew for ₹{amount} — UPI: {upi}. Thank you! 🙏',
};

// Each language keeps the same {placeholders} and the "— UPI: {upi}" clause, so renderTemplate can drop it when there is no UPI ID.
const LOCALE_TEMPLATES: Record<Locale, MessageTemplates> = {
  en: DEFAULT_TEMPLATES,
  hi: {
    expiring: 'नमस्ते {name}, {business} में आपका {plan} प्लान {end_date} को ख़त्म हो रहा है। ₹{amount} देकर रिन्यू करें — UPI: {upi}। धन्यवाद! 🙏',
    overdue: 'नमस्ते {name}, {business} में आपका {plan} प्लान {end_date} को ख़त्म हो गया। जारी रखने के लिए ₹{amount} देकर रिन्यू करें — UPI: {upi}। धन्यवाद! 🙏',
    lowClasses: 'नमस्ते {name}, {business} में आपके {plan} में {classes_left} क्लास बाकी हैं। ₹{amount} देकर रिन्यू करें — UPI: {upi}। धन्यवाद! 🙏',
  },
  kn: {
    expiring: 'ನಮಸ್ಕಾರ {name}, {business} ನಲ್ಲಿ ನಿಮ್ಮ {plan} ಸದಸ್ಯತ್ವ {end_date} ರಂದು ಮುಗಿಯುತ್ತದೆ. ₹{amount} ಪಾವತಿಸಿ ನವೀಕರಿಸಿ — UPI: {upi}. ಧನ್ಯವಾದಗಳು! 🙏',
    overdue: 'ನಮಸ್ಕಾರ {name}, {business} ನಲ್ಲಿ ನಿಮ್ಮ {plan} ಸದಸ್ಯತ್ವ {end_date} ರಂದು ಮುಗಿದಿದೆ. ಮುಂದುವರಿಸಲು ₹{amount} ಪಾವತಿಸಿ ನವೀಕರಿಸಿ — UPI: {upi}. ಧನ್ಯವಾದಗಳು! 🙏',
    lowClasses: 'ನಮಸ್ಕಾರ {name}, {business} ನಲ್ಲಿ ನಿಮ್ಮ {plan} ನಲ್ಲಿ ಇನ್ನು {classes_left} ಕ್ಲಾಸ್‌ಗಳು ಮಾತ್ರ ಬಾಕಿ ಇವೆ. ₹{amount} ಪಾವತಿಸಿ ನವೀಕರಿಸಿ — UPI: {upi}. ಧನ್ಯವಾದಗಳು! 🙏',
  },
};

/** The default reminder wording in a language (a fresh copy). English is DEFAULT_TEMPLATES. */
export function defaultTemplates(locale: Locale = 'en'): MessageTemplates {
  return { ...(LOCALE_TEMPLATES[locale] ?? DEFAULT_TEMPLATES) };
}

export const DEFAULT_REMINDERS: ReminderSettings = {
  remindDaysBefore: 3,
  overdueReminderDays: [0, 3, 7],
  lapseAfterDays: 7,
  lowClassesThreshold: 2,
};
