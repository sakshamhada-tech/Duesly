import { describe, it, expect } from 'vitest';
import { NextResponse } from 'next/server';
import { redirectWithCookies, shouldLeaveLogin } from '../../src/lib/supabase/middleware';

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

describe('shouldLeaveLogin', () => {
  it('sends a signed-in visitor opening /login to the app', () => {
    expect(shouldLeaveLogin({ signedIn: true, pathname: '/login', method: 'GET' })).toBe(true);
  });
  it('lets a server action posted from /login finish (the demo button)', () => {
    expect(shouldLeaveLogin({ signedIn: true, pathname: '/login', method: 'POST' })).toBe(false);
  });
  it('leaves signed-out visitors and other pages alone', () => {
    expect(shouldLeaveLogin({ signedIn: false, pathname: '/login', method: 'GET' })).toBe(false);
    expect(shouldLeaveLogin({ signedIn: true, pathname: '/home', method: 'GET' })).toBe(false);
  });
});
