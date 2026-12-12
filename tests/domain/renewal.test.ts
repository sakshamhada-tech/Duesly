import { describe, it, expect } from 'vitest';
import { defaultRenewalStart, renewalDraft, attendanceTarget } from '../../src/domain/renewal';
import type { Plan, Subscription } from '../../src/domain/types';

const TODAY = '2026-12-12';
let n = 0;
function sub(o: Partial<Subscription> & { startDate: string; endDate: string }): Subscription {
  n += 1;
  return {
    id: `s${n}`, memberId: 'm1', planId: 'pack', planName: 'Plan', kind: 'time', pricePaise: 100000,
    classesTotal: null, classesUsed: 0, exhaustedOn: null, cancelledAt: null, createdAt: '2026-01-01T00:00:00Z',
    ...o,
  };
}
const monthly: Plan = { id: 'monthly', name: 'Monthly', kind: 'time', pricePaise: 150000, durationValue: 1, durationUnit: 'month', classCount: null, archivedAt: null };
const pack: Plan = { id: 'pack', name: '10 classes', kind: 'class_pack', pricePaise: 200000, durationValue: 60, durationUnit: 'day', classCount: 10, archivedAt: null };
const packSub = (o: Partial<Subscription> & { startDate: string; endDate: string }) =>
  sub({ kind: 'class_pack', classesTotal: 10, ...o });

describe('defaultRenewalStart', () => {
  it('starts the day after a running subscription ends', () => {
    expect(defaultRenewalStart(sub({ startDate: '2026-11-20', endDate: '2026-12-19' }), TODAY)).toBe('2026-12-20');
  });
  it('starts today when ended or none', () => {
    expect(defaultRenewalStart(sub({ startDate: '2026-10-01', endDate: '2026-10-30' }), TODAY)).toBe(TODAY);
    expect(defaultRenewalStart(null, TODAY)).toBe(TODAY);
  });
});

describe('renewalDraft', () => {
  it('monthly time plan', () => {
    expect(renewalDraft(monthly, '2026-12-20')).toEqual({ startDate: '2026-12-20', endDate: '2027-01-19', classesTotal: null, pricePaise: 150000 });
  });
  it('class pack', () => {
    const d = renewalDraft(pack, '2026-12-20');
    expect(d.classesTotal).toBe(10);
    expect(d.endDate).toBe('2027-02-17');
  });
});

describe('attendanceTarget', () => {
  it('running pack', () => {
    const s = packSub({ startDate: '2026-12-01', endDate: '2027-01-29', classesUsed: 3 });
    expect(attendanceTarget([s], [pack], TODAY)).toEqual({ subscriptionId: s.id });
  });
  it('exhausted pack with upcoming pack restarts from today', () => {
    const ex = packSub({ startDate: '2026-11-01', endDate: '2026-12-30', classesUsed: 10, exhaustedOn: '2026-12-10' });
    const up = packSub({ startDate: '2026-12-25', endDate: '2027-02-22' });
    expect(attendanceTarget([ex, up], [pack], TODAY)).toEqual({
      subscriptionId: up.id, restart: { startDate: '2026-12-12', endDate: '2027-02-09' },
    });
  });
  it('upcoming pack with missing plan has no restart', () => {
    const ex = packSub({ startDate: '2026-11-01', endDate: '2026-12-30', classesUsed: 10, exhaustedOn: '2026-12-10' });
    const up = packSub({ startDate: '2026-12-25', endDate: '2027-02-22' });
    expect(attendanceTarget([ex, up], [], TODAY)).toEqual({ subscriptionId: up.id });
  });
  it('exhausted with no upcoming', () => {
    const ex = packSub({ startDate: '2026-11-01', endDate: '2026-12-30', classesUsed: 10, exhaustedOn: '2026-12-10' });
    expect(attendanceTarget([ex], [pack], TODAY)).toEqual({ blocked: 'pack_exhausted' });
  });
  it('expired time plan with no upcoming', () => {
    const s = sub({ startDate: '2026-10-01', endDate: '2026-10-30' });
    expect(attendanceTarget([s], [monthly], TODAY)).toEqual({ blocked: 'expired' });
  });
  it('upcoming time plan is not restarted', () => {
    const s = sub({ startDate: '2026-10-01', endDate: '2026-10-30' });
    const up = sub({ startDate: '2026-12-25', endDate: '2027-01-24' });
    expect(attendanceTarget([s, up], [monthly], TODAY)).toEqual({ blocked: 'expired' });
  });
  it('no subscriptions', () => {
    expect(attendanceTarget([], [pack], TODAY)).toEqual({ blocked: 'no_active_subscription' });
  });
});

import { parseClassesUsed } from '../../src/domain/renewal';
describe('parseClassesUsed', () => {
  it('blank keeps as is', () => expect(parseClassesUsed('  ')).toEqual({ ok: true, value: null }));
  it('whole numbers', () => {
    expect(parseClassesUsed('0')).toEqual({ ok: true, value: 0 });
    expect(parseClassesUsed(' 7 ')).toEqual({ ok: true, value: 7 });
  });
  it('rejects non-integers instead of silently keeping the old value', () => {
    for (const bad of ['1O', '1.5', '-1', 'abc', '1e3', '1234567']) expect(parseClassesUsed(bad)).toEqual({ ok: false });
  });
});

import { overlapsCurrentPeriod } from '../../src/domain/renewal';
describe('overlapsCurrentPeriod', () => {
  it('warns when the start is on or before the current end', () => {
    expect(overlapsCurrentPeriod('2026-12-12', '2026-12-20')).toBe(true);
    expect(overlapsCurrentPeriod('2026-12-20', '2026-12-20')).toBe(true);
  });
  it('is fine from the day after', () => expect(overlapsCurrentPeriod('2026-12-21', '2026-12-20')).toBe(false));
  it('ignores a half-typed date', () => expect(overlapsCurrentPeriod('', '2026-12-20')).toBe(false));
});
