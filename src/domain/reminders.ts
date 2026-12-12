import { addDays } from './dates';
import type { StatusResult } from './status';
import type { ISODate, ReminderSettings } from './types';

export type ReminderTrigger = 'before_expiry' | 'expiry_day' | `overdue_${number}` | 'low_classes';
export type TemplateKey = 'expiring' | 'overdue' | 'lowClasses';

export function dueTrigger(st: StatusResult, r: ReminderSettings, today: ISODate): ReminderTrigger | null {
  if (st.status === 'lapsed' || st.status === 'no_plan' || st.upcoming !== null || st.renewedBy !== null) return null;
  const sub = st.inEffect;
  if (!sub) return null;

  if (st.daysSinceExpiry !== null && st.lastValidDay !== null) {
    const lvd = st.lastValidDay;
    let best: { date: ISODate; trigger: ReminderTrigger } = { date: lvd, trigger: 'expiry_day' };
    for (const n of r.overdueReminderDays) {
      if (n <= 0) continue;
      const date = addDays(lvd, n);
      if (date <= today && date > best.date) best = { date, trigger: `overdue_${n}` };
    }
    return best.trigger;
  }

  if (today >= sub.endDate) return 'expiry_day';
  if (today >= addDays(sub.endDate, -r.remindDaysBefore)) return 'before_expiry';
  if (st.classesLeft !== null && st.classesLeft <= r.lowClassesThreshold) return 'low_classes';
  return null;
}

export function templateKeyFor(t: ReminderTrigger, st: StatusResult): TemplateKey {
  if (t.startsWith('overdue_')) return 'overdue';
  if (t === 'expiry_day' && st.daysSinceExpiry !== null) return 'overdue';
  if (t === 'low_classes') return 'lowClasses';
  return 'expiring';
}

export interface ReminderLogEntry { subscriptionId: string; trigger: ReminderTrigger; sentAt: string }

export function needsReminder(
  st: StatusResult, r: ReminderSettings, today: ISODate, logs: ReminderLogEntry[],
): { trigger: ReminderTrigger; templateKey: TemplateKey } | null {
  const trigger = dueTrigger(st, r, today);
  if (trigger === null || st.inEffect === null) return null;
  const id = st.inEffect.id;
  if (logs.some((l) => l.subscriptionId === id && l.trigger === trigger)) return null;
  return { trigger, templateKey: templateKeyFor(trigger, st) };
}
