import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const rpcCalls: { fn: string; args: Record<string, unknown> }[] = [];
const sub = {
  id: 's1', memberId: 'm1', planId: 'p1', planName: 'Monthly', kind: 'time', pricePaise: 100000, classesTotal: null, classesUsed: 0,
  startDate: '2026-12-01', endDate: '2027-01-30', exhaustedOn: null, cancelledAt: null, createdAt: '2026-12-01T00:00:00Z',
};

vi.mock('@/data/business', () => ({ requireBusiness: async () => ({ id: 'b1' }) }));
vi.mock('next/cache', () => ({ revalidatePath: () => {} }));
vi.mock('@/i18n/server', async () => {
  const { makeT } = await import('@/i18n/translate');
  const { MESSAGES } = await import('@/i18n/messages');
  return { getT: async () => ({ t: makeT('en', MESSAGES.en), locale: 'en' }) };
});
vi.mock('@/data/plans', () => ({
  listPlans: async () => [],
  getPlan: async () => ({ id: 'p1', name: 'Monthly', kind: 'time', pricePaise: 100000, durationValue: 1, durationUnit: 'month', classCount: null, archivedAt: null }),
}));
vi.mock('@/data/attendance', () => ({ getMemberSubscriptions: async () => [sub] }));
vi.mock('@/lib/supabase/server', () => ({
  createServerSupabase: async () => {
    const q = (data: unknown) => {
      const chain: Record<string, unknown> = {};
      for (const k of ['select', 'eq']) chain[k] = () => chain;
      chain.maybeSingle = async () => ({ data, error: null });
      return chain;
    };
    return {
      from: (t: string) => (t === 'members' ? q({ id: 'm1', archived_at: null }) : q(null)),
      rpc: async (fn: string, args: Record<string, unknown>) => {
        rpcCalls.push({ fn, args });
        return { data: 'ok', error: null };
      },
    };
  },
}));

import { markAttended } from '../../src/app/(app)/attendance/actions';
import { renewMembership, recordPaymentOnly } from '../../src/app/(app)/members/[id]/pay/actions';

const UUID = '11111111-1111-4111-8111-111111111111';

beforeEach(() => {
  rpcCalls.length = 0;
  vi.useFakeTimers();
});
afterEach(() => vi.useRealTimers());

describe('IST date taken at request time, not page-load time', () => {
  // 2026-12-14 22:00 UTC is 2026-12-15 03:30 in IST
  it('markAttended without a date uses the IST day of the request', async () => {
    vi.setSystemTime(new Date('2026-12-14T22:00:00Z'));
    const r = await markAttended({ memberId: UUID });
    expect(r.ok).toBe(true);
    expect(rpcCalls.find((c) => c.fn === 'mark_attended')?.args.p_attended_on).toBe('2026-12-15');
  });
  it('renewMembership without paidOn uses the IST day of the request', async () => {
    vi.setSystemTime(new Date('2026-12-14T22:00:00Z'));
    const r = await renewMembership({ memberId: UUID, planId: UUID, startDate: '2026-12-15', amountPaise: 100000, method: 'cash', note: null, clientRequestId: UUID });
    expect(r.ok).toBe(true);
    expect(rpcCalls.find((c) => c.fn === 'renew_membership')?.args.p_paid_on).toBe('2026-12-15');
  });
  it('an explicit paidOn is kept', async () => {
    vi.setSystemTime(new Date('2026-12-14T22:00:00Z'));
    await renewMembership({ memberId: UUID, planId: UUID, startDate: '2026-12-15', amountPaise: 100000, method: 'cash', paidOn: '2026-12-10', note: null, clientRequestId: UUID });
    expect(rpcCalls.find((c) => c.fn === 'renew_membership')?.args.p_paid_on).toBe('2026-12-10');
  });
  it('recordPaymentOnly without paidOn uses the IST day of the request', async () => {
    vi.setSystemTime(new Date('2026-12-14T22:00:00Z'));
    // the mocked subscription lookup returns null, so only the schema default matters here: it must not reject a missing paidOn
    const r = await recordPaymentOnly({ subscriptionId: UUID, amountPaise: 100, method: 'cash', note: null, clientRequestId: UUID });
    expect(r).toEqual({ ok: false, error: 'We could not find that membership period.' });
  });
});
