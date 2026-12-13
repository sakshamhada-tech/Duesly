import { describe, it, expect, vi, beforeEach } from 'vitest';

const state: { row: unknown; error: unknown; rpcError: unknown } = { row: null, error: null, rpcError: null };

vi.mock('@/lib/supabase/server', () => ({
  createServerSupabase: async () => ({
    from: () => ({ select: () => ({ limit: () => ({ maybeSingle: async () => ({ data: state.row, error: state.error }) }) }) }),
    auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) },
    rpc: async () => ({ data: null, error: state.rpcError }),
  }),
}));
// No request scope in unit tests: the language comes from this cookie value (none means English).
const lang: { cookie: string | undefined } = { cookie: undefined };
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: () => (lang.cookie ? { value: lang.cookie } : undefined) }),
  headers: async () => ({ get: () => null }),
}));
vi.mock('next/navigation', () => ({ redirect: (to: string) => { throw new Error(`REDIRECT ${to}`); } }));

import { getCurrentBusiness, requireBusiness } from '../../src/data/business';
import { completeOnboarding } from '../../src/app/onboarding/actions';

beforeEach(() => { state.row = null; state.error = null; state.rpcError = null; });

describe('getCurrentBusiness', () => {
  it('throws on a database error instead of returning null (no bounce to onboarding)', async () => {
    state.error = { message: 'connection reset' };
    await expect(getCurrentBusiness()).rejects.toThrow();
    await expect(requireBusiness()).rejects.toThrow('Could not load your business');
  });
  it('returns null when the user genuinely has no business', async () => {
    expect(await getCurrentBusiness()).toBeNull();
    await expect(requireBusiness()).rejects.toThrow('REDIRECT /onboarding');
  });
});

describe('completeOnboarding', () => {
  const input = { name: 'FitZone', type: 'gym' as const, upiId: null, plans: [{ name: 'Monthly', kind: 'time' as const, pricePaise: 100000, durationValue: 1, durationUnit: 'month' as const, classCount: null }] };
  it('treats "already has a business" as success', async () => {
    state.rpcError = { code: 'P0001', message: 'user already has a business' };
    expect(await completeOnboarding(input)).toEqual({ ok: true });
  });
  it('still reports other failures', async () => {
    state.rpcError = { code: '500', message: 'boom' };
    expect((await completeOnboarding(input)).ok).toBe(false);
  });
});
