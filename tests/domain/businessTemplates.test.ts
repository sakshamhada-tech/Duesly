import { describe, it, expect } from 'vitest';
import { presetFor } from '../../src/domain/businessTemplates';
import { renderTemplate, DEFAULT_TEMPLATES, defaultTemplates } from '../../src/domain/templates';
import type { BusinessType } from '../../src/domain/types';

const types: BusinessType[] = ['gym', 'library', 'yoga', 'dance', 'other'];

describe('presetFor', () => {
  it('yoga has a 12-class pack', () => {
    const p = presetFor('yoga').plans.find((x) => x.kind === 'class_pack' && x.classCount === 12);
    expect(p).toMatchObject({ pricePaise: 250000, durationValue: 60, durationUnit: 'day' });
  });
  it('gym prices', () => {
    expect(presetFor('gym').plans.map((p) => p.pricePaise)).toEqual([150000, 400000, 750000, 1300000]);
  });
  it.each(types)('%s templates render without leftover braces', (t) => {
    const { templates, plans } = presetFor(t);
    expect(plans.length).toBeGreaterThan(0);
    expect(templates).toEqual(DEFAULT_TEMPLATES);
    for (const tpl of Object.values(templates)) {
      const out = renderTemplate(tpl, { name: 'A', business: 'B', plan: 'C', endDate: '2026-12-15', amountPaise: 150000, upi: 'x@y', classesLeft: 1 });
      expect(out).not.toContain('{');
    }
  });
  it('names plans and templates in the owner language; English unchanged', () => {
    expect(presetFor('yoga').plans.map((p) => p.name)).toEqual(['Monthly', '8-class pack', '12-class pack']);
    const hi = presetFor('gym', 'hi');
    expect(hi.plans.map((p) => p.pricePaise)).toEqual(presetFor('gym').plans.map((p) => p.pricePaise));
    expect(hi.plans[0].name).not.toBe('Monthly');
    expect(hi.templates).toEqual(defaultTemplates('hi'));
    expect(presetFor('library', 'kn').templates).toEqual(defaultTemplates('kn'));
  });
});
