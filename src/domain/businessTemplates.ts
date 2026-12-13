import type { BusinessType, DurationUnit, MessageTemplates, Plan } from './types';
import type { Locale } from '../i18n/config';
import { defaultTemplates } from './templates';

type PlanPreset = Omit<Plan, 'id' | 'archivedAt'>;

function timePlan(name: string, rupees: number, value: number, unit: DurationUnit): PlanPreset {
  return { name, kind: 'time', pricePaise: rupees * 100, durationValue: value, durationUnit: unit, classCount: null };
}
function pack(name: string, rupees: number, classes: number, days: number): PlanPreset {
  return { name, kind: 'class_pack', pricePaise: rupees * 100, durationValue: days, durationUnit: 'day', classCount: classes };
}

type PresetName = 'monthly' | 'quarterly' | 'halfYearly' | 'yearly' | 'monthlySeat' | 'quarterlySeat' | 'pack8' | 'pack12';

// Preset plan names are saved as the owner's own plan names at setup, so they start in the owner's language.
const PLAN_NAMES: Record<Locale, Record<PresetName, string>> = {
  en: {
    monthly: 'Monthly',
    quarterly: 'Quarterly',
    halfYearly: 'Half-yearly',
    yearly: 'Yearly',
    monthlySeat: 'Monthly seat',
    quarterlySeat: 'Quarterly seat',
    pack8: '8-class pack',
    pack12: '12-class pack',
  },
  hi: {
    monthly: 'मासिक',
    quarterly: 'तिमाही',
    halfYearly: 'छमाही',
    yearly: 'सालाना',
    monthlySeat: 'मासिक सीट',
    quarterlySeat: 'तिमाही सीट',
    pack8: '8 क्लास पैक',
    pack12: '12 क्लास पैक',
  },
  kn: {
    monthly: 'ಮಾಸಿಕ',
    quarterly: 'ತ್ರೈಮಾಸಿಕ',
    halfYearly: 'ಅರ್ಧ ವಾರ್ಷಿಕ',
    yearly: 'ವಾರ್ಷಿಕ',
    monthlySeat: 'ಮಾಸಿಕ ಸೀಟ್',
    quarterlySeat: 'ತ್ರೈಮಾಸಿಕ ಸೀಟ್',
    pack8: '8 ಕ್ಲಾಸ್ ಪ್ಯಾಕ್',
    pack12: '12 ಕ್ಲಾಸ್ ಪ್ಯಾಕ್',
  },
};

/** Starting plans and reminder wording for a business type, in the owner's language (default English). */
export function presetFor(type: BusinessType, locale: Locale = 'en'): { plans: PlanPreset[]; templates: MessageTemplates } {
  const n = PLAN_NAMES[locale] ?? PLAN_NAMES.en;
  let plans: PlanPreset[];
  switch (type) {
    case 'gym':
      plans = [
        timePlan(n.monthly, 1500, 1, 'month'),
        timePlan(n.quarterly, 4000, 3, 'month'),
        timePlan(n.halfYearly, 7500, 6, 'month'),
        timePlan(n.yearly, 13000, 1, 'year'),
      ];
      break;
    case 'library':
      plans = [timePlan(n.monthlySeat, 800, 1, 'month'), timePlan(n.quarterlySeat, 2200, 3, 'month')];
      break;
    case 'yoga':
    case 'dance':
      plans = [timePlan(n.monthly, 2000, 1, 'month'), pack(n.pack8, 1800, 8, 45), pack(n.pack12, 2500, 12, 60)];
      break;
    default:
      plans = [timePlan(n.monthly, 1000, 1, 'month')];
  }
  return { plans, templates: defaultTemplates(locale) };
}
