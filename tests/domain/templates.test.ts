import { describe, it, expect } from 'vitest';
import { firstName, reminderAmountPaise, renderTemplate, whatsappUrl, DEFAULT_TEMPLATES, DEFAULT_REMINDERS, defaultTemplates } from '../../src/domain/templates';
import type { Plan, Subscription } from '../../src/domain/types';

const vars = { name: 'Priya', business: 'FitZone', plan: 'Monthly', endDate: '2026-12-15', amountPaise: 150000, upi: 'fitzone@okaxis' as string | null, classesLeft: 2 as number | null };

function plan(o: Partial<Plan> = {}): Plan {
  return { id: 'p', name: 'Monthly', kind: 'time', pricePaise: 160000, durationValue: 1, durationUnit: 'month', classCount: null, archivedAt: null, ...o };
}
const sub = { pricePaise: 150000 } as Subscription;

describe('templates', () => {
  it('firstName', () => {
    expect(firstName('Priya Sharma')).toBe('Priya');
    expect(firstName('  ')).toBe('');
  });
  it('renders with upi', () => {
    expect(renderTemplate(DEFAULT_TEMPLATES.expiring, vars)).toBe('Hi Priya, your Monthly membership at FitZone ends on 15 Dec 2026. Renew for ₹1,500 — UPI: fitzone@okaxis. Thank you! 🙏');
  });
  it('strips upi clause when null', () => {
    expect(renderTemplate(DEFAULT_TEMPLATES.expiring, { ...vars, upi: null })).toBe('Hi Priya, your Monthly membership at FitZone ends on 15 Dec 2026. Renew for ₹1,500. Thank you! 🙏');
  });
  it('leaves unknown placeholders', () => {
    expect(renderTemplate('Hi {foo} {name}', vars)).toBe('Hi {foo} Priya');
  });
  it('whatsappUrl round-trips, emoji included', () => {
    const text = 'Hi Priya & co — ₹1,500\nThanks 🙏 👋';
    const url = new URL(whatsappUrl('+919876543210', text));
    expect(url.origin + url.pathname).toBe('https://api.whatsapp.com/send');
    expect(url.searchParams.get('phone')).toBe('919876543210');
    expect(url.searchParams.get('text')).toBe(text);
  });
  it('whatsappUrl skips the wa.me redirect, which turns emoji into "�"', () => {
    const url = whatsappUrl('+919876543210', 'Thanks 🙏');
    expect(url).not.toContain('wa.me');
    expect(url).toContain('%F0%9F%99%8F');
  });
  it('whatsappUrl without a number lets the owner pick the chat (demo)', () => {
    expect(whatsappUrl(null, 'Hi')).toBe('https://api.whatsapp.com/send?text=Hi');
  });
  it('reminderAmountPaise', () => {
    expect(reminderAmountPaise(plan(), sub)).toBe(160000);
    expect(reminderAmountPaise(plan({ archivedAt: '2026-01-01T00:00:00Z' }), sub)).toBe(150000);
    expect(reminderAmountPaise(undefined, sub)).toBe(150000);
  });
  it('default reminders', () => {
    expect(DEFAULT_REMINDERS).toEqual({ remindDaysBefore: 3, overdueReminderDays: [0, 3, 7], lapseAfterDays: 7, lowClassesThreshold: 2 });
  });
  it('English defaults are DEFAULT_TEMPLATES', () => {
    expect(defaultTemplates('en')).toEqual(DEFAULT_TEMPLATES);
    expect(defaultTemplates()).toEqual(DEFAULT_TEMPLATES);
  });
  const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
  it.each(['hi', 'kn'] as const)('%s defaults keep the English placeholders and drop the UPI clause when there is none', (locale) => {
    const tpls = defaultTemplates(locale);
    for (const key of ['expiring', 'overdue', 'lowClasses'] as const) {
      expect(tpls[key]).not.toBe(DEFAULT_TEMPLATES[key]);
      expect(placeholders(tpls[key])).toBe(placeholders(DEFAULT_TEMPLATES[key]));
      const out = renderTemplate(tpls[key], { ...vars, upi: null }, locale);
      expect(out).not.toContain('{');
      expect(out).not.toContain('UPI');
    }
  });
});
