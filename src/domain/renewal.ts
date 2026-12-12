import { addDays, planEndDate } from './dates';
import { isEnded, subscriptionInEffect, upcomingSubscription } from './status';
import type { ISODate, Plan, Subscription } from './types';

export function defaultRenewalStart(inEffect: Subscription | null, today: ISODate): ISODate {
  if (inEffect && !isEnded(inEffect, today)) return addDays(inEffect.endDate, 1);
  return today;
}

export function renewalDraft(plan: Plan, start: ISODate): {
  startDate: ISODate; endDate: ISODate; classesTotal: number | null; pricePaise: number;
} {
  return {
    startDate: start,
    endDate: planEndDate(start, plan.durationValue, plan.durationUnit),
    classesTotal: plan.kind === 'class_pack' ? plan.classCount : null,
    pricePaise: plan.pricePaise,
  };
}

export type AttendanceTarget =
  | { subscriptionId: string; restart?: { startDate: ISODate; endDate: ISODate } }
  | { blocked: 'no_active_subscription' | 'pack_exhausted' | 'expired' };

export function attendanceTarget(subs: Subscription[], plans: Plan[], today: ISODate): AttendanceTarget {
  const inEffect = subscriptionInEffect(subs, today);
  if (inEffect && !isEnded(inEffect, today)) return { subscriptionId: inEffect.id };

  const upcoming = upcomingSubscription(subs, today);
  if (upcoming && upcoming.kind === 'class_pack') {
    const plan = plans.find((p) => p.id === upcoming.planId);
    if (!plan) return { subscriptionId: upcoming.id };
    return {
      subscriptionId: upcoming.id,
      restart: { startDate: today, endDate: planEndDate(today, plan.durationValue, plan.durationUnit) },
    };
  }

  if (!inEffect) return { blocked: 'no_active_subscription' };
  return { blocked: inEffect.exhaustedOn !== null ? 'pack_exhausted' : 'expired' };
}
