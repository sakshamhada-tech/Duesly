import { describe, it, expect } from 'vitest';
import { dueTrigger, templateKeyFor, needsReminder } from '../../src/domain/reminders';
import { memberStatus } from '../../src/domain/status';
import type { ReminderSettings, Subscription } from '../../src/domain/types';

const R: ReminderSettings = { remindDaysBefore: 3, overdueReminderDays: [0, 3, 7], lapseAfterDays: 7, lowClassesThreshold: 2 };
const TODAY = '2026-12-12';
let n = 0;
function sub(o: Partial<Subscription> & { startDate: string; endDate: string }): Subscription {
  n += 1;
  return {
    id: `s${n}`, memberId: 'm1', planId: 'p1', planName: 'Plan', kind: 'time', pricePaise: 100000,
    classesTotal: null, classesUsed: 0, exhaustedOn: null, cancelledAt: null, createdAt: '2026-01-01T00:00:00Z',
    ...o,
  };
}
const st = (subs: Subscription[]) => memberStatus(subs, TODAY, R);
const endsOn = (endDate: string) => st([sub({ startDate: '2026-01-01', endDate })]);

describe('dueTrigger', () => {
  it('null when far from expiry', () => expect(dueTrigger(endsOn('2026-12-20'), R, TODAY)).toBeNull());
  it('before_expiry', () => expect(dueTrigger(endsOn('2026-12-15'), R, TODAY)).toBe('before_expiry'));
  it('expiry_day', () => expect(dueTrigger(endsOn('2026-12-12'), R, TODAY)).toBe('expiry_day'));
  it('ended yesterday is still expiry_day', () => expect(dueTrigger(endsOn('2026-12-11'), R, TODAY)).toBe('expiry_day'));
  it('overdue_3', () => expect(dueTrigger(endsOn('2026-12-09'), R, TODAY)).toBe('overdue_3'));
  it('overdue_7', () => expect(dueTrigger(endsOn('2026-12-05'), R, TODAY)).toBe('overdue_7'));
  it('lapsed is null', () => expect(dueTrigger(endsOn('2026-12-04'), R, TODAY)).toBeNull());
  it('low_classes', () => {
    const s = st([sub({ kind: 'class_pack', classesTotal: 10, classesUsed: 8, startDate: '2026-12-01', endDate: '2027-03-01' })]);
    expect(dueTrigger(s, R, TODAY)).toBe('low_classes');
  });
  it('null when an upcoming subscription exists', () => {
    const s = st([sub({ startDate: '2026-11-01', endDate: '2026-12-13' }), sub({ startDate: '2026-12-14', endDate: '2027-01-13' })]);
    expect(dueTrigger(s, R, TODAY)).toBeNull();
  });
  it('null for no_plan', () => expect(dueTrigger(st([]), R, TODAY)).toBeNull());
});

describe('templateKeyFor', () => {
  it('expiry_day ended -> overdue', () => expect(templateKeyFor('expiry_day', endsOn('2026-12-11'))).toBe('overdue'));
  it('expiry_day not ended -> expiring', () => expect(templateKeyFor('expiry_day', endsOn('2026-12-12'))).toBe('expiring'));
  it('overdue_3 -> overdue', () => expect(templateKeyFor('overdue_3', endsOn('2026-12-09'))).toBe('overdue'));
  it('low_classes', () => expect(templateKeyFor('low_classes', endsOn('2027-03-01'))).toBe('lowClasses'));
  it('before_expiry -> expiring', () => expect(templateKeyFor('before_expiry', endsOn('2026-12-15'))).toBe('expiring'));
});

describe('needsReminder', () => {
  it('null when same trigger already logged', () => {
    const s = sub({ startDate: '2026-01-01', endDate: '2026-12-15' });
    expect(needsReminder(st([s]), R, TODAY, [{ subscriptionId: s.id, trigger: 'before_expiry', sentAt: '2026-12-12T05:00:00Z' }])).toBeNull();
  });
  it('different trigger still shows after missed day', () => {
    const s = sub({ startDate: '2026-01-01', endDate: '2026-12-12' });
    const r = needsReminder(st([s]), R, TODAY, [{ subscriptionId: s.id, trigger: 'before_expiry', sentAt: '2026-12-09T05:00:00Z' }]);
    expect(r).toEqual({ trigger: 'expiry_day', templateKey: 'expiring' });
  });
  it('log for another subscription does not suppress', () => {
    const s = sub({ startDate: '2026-01-01', endDate: '2026-12-15' });
    expect(needsReminder(st([s]), R, TODAY, [{ subscriptionId: 'other', trigger: 'before_expiry', sentAt: 'x' }]))
      .toEqual({ trigger: 'before_expiry', templateKey: 'expiring' });
  });
});

describe('overlapping renewal and anti-spam', () => {
  it('no trigger when a renewal already started', () => {
    const s = st([sub({ startDate: '2026-11-01', endDate: '2026-12-14' }), sub({ startDate: TODAY, endDate: '2027-01-11' })]);
    expect(dueTrigger(s, R, TODAY)).toBeNull();
  });
  it('a reminder already logged for (subscription, trigger) is not offered again', () => {
    const s = endsOn('2026-12-15');
    const id = s.inEffect!.id;
    expect(needsReminder(s, R, TODAY, [])).toEqual({ trigger: 'before_expiry', templateKey: 'expiring' });
    expect(needsReminder(s, R, TODAY, [{ subscriptionId: id, trigger: 'before_expiry', sentAt: '2026-12-12T01:00:00Z' }])).toBeNull();
    // a different trigger for the same subscription is still offered
    expect(needsReminder(s, R, TODAY, [{ subscriptionId: id, trigger: 'expiry_day', sentAt: '2026-12-12T01:00:00Z' }])).not.toBeNull();
  });
});
