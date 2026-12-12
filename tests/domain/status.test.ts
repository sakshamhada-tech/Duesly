import { describe, it, expect } from 'vitest';
import { memberStatus, classesLeft, isEnded, subscriptionInEffect, upcomingSubscription } from '../../src/domain/status';
import type { Subscription, ReminderSettings } from '../../src/domain/types';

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
const time = (end: string, start = '2026-11-01') => sub({ startDate: start, endDate: end });
const pack = (used: number, o: Partial<Subscription> = {}) =>
  sub({ kind: 'class_pack', classesTotal: 10, classesUsed: used, startDate: '2026-11-01', endDate: '2027-01-30', ...o });

describe('memberStatus', () => {
  it('no subs / only cancelled -> no_plan', () => {
    expect(memberStatus([], TODAY, R).status).toBe('no_plan');
    const r = memberStatus([sub({ startDate: '2026-11-01', endDate: '2027-01-01', cancelledAt: '2026-11-02T00:00:00Z' })], TODAY, R);
    expect(r.status).toBe('no_plan');
    expect(r.inEffect).toBeNull();
    expect(r.lastValidDay).toBeNull();
  });

  it('time plan active / due_soon', () => {
    const a = memberStatus([time('2026-12-31')], TODAY, R);
    expect(a.status).toBe('active');
    expect(a.daysToExpiry).toBe(19);
    expect(a.daysSinceExpiry).toBeNull();
    expect(a.classesLeft).toBeNull();
    expect(memberStatus([time('2026-12-15')], TODAY, R).status).toBe('due_soon');
    const z = memberStatus([time('2026-12-12')], TODAY, R);
    expect(z.status).toBe('due_soon');
    expect(z.daysToExpiry).toBe(0);
  });

  it('ended: overdue then lapsed', () => {
    const o = memberStatus([time('2026-12-11')], TODAY, R);
    expect(o.status).toBe('overdue');
    expect(o.daysSinceExpiry).toBe(1);
    expect(o.daysToExpiry).toBeNull();
    expect(o.lastValidDay).toBe('2026-12-11');
    const e = memberStatus([time('2026-12-05')], TODAY, R);
    expect(e.status).toBe('overdue');
    expect(e.daysSinceExpiry).toBe(7);
    expect(memberStatus([time('2026-12-04')], TODAY, R).status).toBe('lapsed');
  });

  it('class packs', () => {
    const a = memberStatus([pack(7)], TODAY, R);
    expect(a.status).toBe('active');
    expect(a.classesLeft).toBe(3);
    expect(memberStatus([pack(8)], TODAY, R).status).toBe('due_soon');
    const x = memberStatus([pack(10, { exhaustedOn: '2026-12-12' })], TODAY, R);
    expect(x.status).toBe('overdue');
    expect(x.daysSinceExpiry).toBe(0);
    expect(x.lastValidDay).toBe('2026-12-12');
  });

  it('lastValidDay is the earlier of exhaustedOn and endDate', () => {
    const s = pack(10, { exhaustedOn: '2026-12-10', endDate: '2026-12-09' });
    expect(memberStatus([s], TODAY, R).lastValidDay).toBe('2026-12-09');
  });

  it('early renewal: in effect A, upcoming B, status active', () => {
    const A = time('2026-12-19', '2026-11-20');
    const B = time('2027-01-19', '2026-12-20');
    const r = memberStatus([B, A], TODAY, R);
    expect(r.inEffect?.id).toBe(A.id);
    expect(r.upcoming?.id).toBe(B.id);
    expect(r.status).toBe('active');
  });

  it('renewed after lapse with future start -> active', () => {
    const A = time('2026-11-01', '2026-10-01');
    const B = time('2027-01-19', '2026-12-20');
    const r = memberStatus([A, B], TODAY, R);
    expect(r.status).toBe('active');
    expect(r.upcoming?.id).toBe(B.id);
  });

  it('only a future sub: inEffect null, active', () => {
    const B = time('2027-01-19', '2026-12-20');
    const r = memberStatus([B], TODAY, R);
    expect(r.inEffect).toBeNull();
    expect(r.upcoming?.id).toBe(B.id);
    expect(r.status).toBe('active');
    expect(r.daysToExpiry).toBeNull();
  });

  it('two started subs: exhausted first, running second -> second in effect', () => {
    const first = pack(10, { exhaustedOn: '2026-12-01', startDate: '2026-11-01' });
    const second = pack(2, { startDate: '2026-12-02', endDate: '2027-02-01' });
    expect(subscriptionInEffect([first, second], TODAY)?.id).toBe(second.id);
  });

  it('all ended: latest lastValidDay is in effect', () => {
    const a = time('2026-11-01', '2026-10-01');
    const b = time('2026-12-01', '2026-11-02');
    expect(subscriptionInEffect([a, b], TODAY)?.id).toBe(b.id);
  });
});

describe('helpers', () => {
  it('classesLeft / isEnded / upcomingSubscription', () => {
    expect(classesLeft(time('2026-12-31'))).toBeNull();
    expect(classesLeft(pack(4))).toBe(6);
    expect(isEnded(time('2026-12-12'), TODAY)).toBe(false);
    expect(isEnded(time('2026-12-11'), TODAY)).toBe(true);
    expect(isEnded(pack(10, { exhaustedOn: '2026-12-12' }), TODAY)).toBe(true);
    const u1 = time('2027-02-01', '2027-01-01');
    const u2 = time('2027-01-01', '2026-12-20');
    expect(upcomingSubscription([u1, u2], TODAY)?.id).toBe(u2.id);
  });
});

describe('overlapping renewal', () => {
  it('a renewal started today while the old period runs counts as renewed', () => {
    const old = time('2026-12-14');
    const renewal = sub({ startDate: TODAY, endDate: '2027-01-11' });
    const r = memberStatus([old, renewal], TODAY, R);
    expect(r.status).toBe('active');
    expect(r.renewedBy?.id).toBe(renewal.id);
  });
  it('a renewal that ends no later is not a renewal', () => {
    const r = memberStatus([time('2026-12-14'), sub({ startDate: TODAY, endDate: '2026-12-14' })], TODAY, R);
    expect(r.status).toBe('due_soon');
    expect(r.renewedBy).toBeNull();
  });
  it('a cancelled overlapping renewal is ignored', () => {
    const r = memberStatus([time('2026-12-14'), sub({ startDate: TODAY, endDate: '2027-01-11', cancelledAt: '2026-12-12T00:00:00Z' })], TODAY, R);
    expect(r.status).toBe('due_soon');
  });
  it('class pack: new pack started while the old one has few classes left', () => {
    const old = pack(9);
    const fresh = pack(0, { startDate: TODAY, endDate: '2027-03-01' });
    const r = memberStatus([old, fresh], TODAY, R);
    expect(r.status).toBe('active');
    expect(r.renewedBy?.id).toBe(fresh.id);
  });
});
