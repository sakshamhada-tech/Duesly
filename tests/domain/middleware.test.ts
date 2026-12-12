import { describe, it, expect } from 'vitest';
import { NextResponse } from 'next/server';
import { redirectWithCookies } from '../../src/lib/supabase/middleware';

describe('redirectWithCookies', () => {
  it('keeps refreshed session cookies on the redirect response', () => {
    const from = NextResponse.next();
    from.cookies.set('sb-access-token', 'new-token', { path: '/', httpOnly: true });
    from.cookies.set('sb-refresh-token', 'new-refresh', { path: '/' });
    const res = redirectWithCookies(new URL('http://localhost:3000/login'), from);
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe('http://localhost:3000/login');
    expect(res.cookies.get('sb-access-token')?.value).toBe('new-token');
    expect(res.cookies.get('sb-refresh-token')?.value).toBe('new-refresh');
    expect(res.headers.get('set-cookie')).toContain('HttpOnly');
  });
});
