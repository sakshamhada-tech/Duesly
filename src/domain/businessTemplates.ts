import type { BusinessType, DurationUnit, MessageTemplates, Plan } from './types';
import { DEFAULT_TEMPLATES } from './templates';

type PlanPreset = Omit<Plan, 'id' | 'archivedAt'>;

function timePlan(name: string, rupees: number, value: number, unit: DurationUnit): PlanPreset {
  return { name, kind: 'time', pricePaise: rupees * 100, durationValue: value, durationUnit: unit, classCount: null };
}
function pack(name: string, rupees: number, classes: number, days: number): PlanPreset {
  return { name, kind: 'class_pack', pricePaise: rupees * 100, durationValue: days, durationUnit: 'day', classCount: classes };
}

export function presetFor(type: BusinessType): { plans: PlanPreset[]; templates: MessageTemplates } {
  let plans: PlanPreset[];
  switch (type) {
    case 'gym':
      plans = [
        timePlan('Monthly', 1500, 1, 'month'),
        timePlan('Quarterly', 4000, 3, 'month'),
        timePlan('Half-yearly', 7500, 6, 'month'),
        timePlan('Yearly', 13000, 1, 'year'),
      ];
      break;
    case 'library':
      plans = [timePlan('Monthly seat', 800, 1, 'month'), timePlan('Quarterly seat', 2200, 3, 'month')];
      break;
    case 'yoga':
    case 'dance':
      plans = [timePlan('Monthly', 2000, 1, 'month'), pack('8-class pack', 1800, 8, 45), pack('12-class pack', 2500, 12, 60)];
      break;
    default:
      plans = [timePlan('Monthly', 1000, 1, 'month')];
  }
  return { plans, templates: { ...DEFAULT_TEMPLATES } };
}
