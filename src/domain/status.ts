import { daysBetween } from './dates';
import type { ISODate, ReminderSettings, Subscription } from './types';

export type MemberStatus = 'no_plan' | 'active' | 'due_soon' | 'overdue' | 'lapsed';

export interface StatusResult {
  status: MemberStatus;
  inEffect: Subscription | null;
  upcoming: Subscription | null;
  /** A later, non-cancelled subscription that has already started and ends after the one in effect. */
  renewedBy: Subscription | null;
  classesLeft: number | null;
  lastValidDay: ISODate | null;
  daysToExpiry: number | null;
  daysSinceExpiry: number | null;
}

export function classesLeft(s: Subscription): number | null {
  if (s.kind !== 'class_pack' || s.classesTotal === null) return null;
  return s.classesTotal - s.classesUsed;
}

export function isEnded(s: Subscription, today: ISODate): boolean {
  return today > s.endDate || s.exhaustedOn !== null;
}

/** Earlier of exhaustedOn and endDate. */
function lastValidDay(s: Subscription): ISODate {
  return s.exhaustedOn !== null && s.exhaustedOn < s.endDate ? s.exhaustedOn : s.endDate;
}

const live = (subs: Subscription[]) => subs.filter((s) => s.cancelledAt === null);

export function subscriptionInEffect(subs: Subscription[], today: ISODate): Subscription | null {
  const started = live(subs).filter((s) => s.startDate <= today);
  if (started.length === 0) return null;
  const running = started.filter((s) => !isEnded(s, today)).sort((a, b) => a.startDate.localeCompare(b.startDate));
  if (running.length > 0) return running[0];
  return started.reduce((best, s) => (lastValidDay(s) > lastValidDay(best) ? s : best));
}

export function upcomingSubscription(subs: Subscription[], today: ISODate): Subscription | null {
  const future = live(subs).filter((s) => s.startDate > today).sort((a, b) => a.startDate.localeCompare(b.startDate));
  return future[0] ?? null;
}

function overlappingRenewal(subs: Subscription[], inEffect: Subscription | null, today: ISODate): Subscription | null {
  if (!inEffect || isEnded(inEffect, today)) return null;
  const later = live(subs).filter((s) =>
    s.id !== inEffect.id && s.startDate <= today && s.startDate >= inEffect.startDate && !isEnded(s, today) && s.endDate > inEffect.endDate,
  );
  return later.sort((a, b) => b.endDate.localeCompare(a.endDate))[0] ?? null;
}

export function memberStatus(subs: Subscription[], today: ISODate, r: ReminderSettings): StatusResult {
  const inEffect = subscriptionInEffect(subs, today);
  const upcoming = upcomingSubscription(subs, today);
  const renewedBy = overlappingRenewal(subs, inEffect, today);
  const ended = inEffect !== null && isEnded(inEffect, today);
  const lvd = inEffect ? lastValidDay(inEffect) : null;
  const left = inEffect ? classesLeft(inEffect) : null;
  const daysToExpiry = inEffect && !ended ? daysBetween(today, inEffect.endDate) : null;
  const daysSinceExpiry = ended && lvd !== null ? daysBetween(lvd, today) : null;

  let status: MemberStatus;
  if (!inEffect && !upcoming) status = 'no_plan';
  else if (upcoming || renewedBy) status = 'active';
  else if (!ended) {
    const soon = (daysToExpiry !== null && daysToExpiry <= r.remindDaysBefore) ||
      (left !== null && left <= r.lowClassesThreshold);
    status = soon ? 'due_soon' : 'active';
  } else status = (daysSinceExpiry ?? 0) <= r.lapseAfterDays ? 'overdue' : 'lapsed';

  return { status, inEffect, upcoming, renewedBy, classesLeft: left, lastValidDay: lvd, daysToExpiry, daysSinceExpiry };
}
