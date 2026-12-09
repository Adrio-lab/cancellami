import { describe, expect, it } from 'vitest';
import { BROKERS } from './catalog';
import { identification, letter } from './letters';
import { EMPTY_PROFILE } from './profile';
import type { Broker } from './types';

const p = { ...EMPTY_PROFILE, name: 'Mario Rossi', emails: ['mario@example.com', 'm.rossi@example.org'] };
const eu: Broker = { id: 'x', name: 'Esempio', region: 'EU', category: 'adtech', emails: ['dpo@x.eu'], form: null, note: null, verified: '2026-12-09' };
const us: Broker = { ...eu, region: 'US', category: 'people' };

describe('letter', () => {
  it('addresses the broker and lists only filled-in fields', () => {
    const m = letter(eu, p, 'it', 'request');
    expect(m.to).toEqual(['dpo@x.eu']);
    expect(m.body).toContain('Spett.le Esempio');
    expect(m.body).toContain('mario@example.com, m.rossi@example.org');
    expect(m.body).not.toContain('Telefono');
    expect(m.body).not.toMatch(/\n{3,}/);
  });
  it('adds the category paragraph', () => {
    expect(letter(eu, p, 'en', 'request').body).toContain('advertising IDs');
    expect(letter(us, p, 'en', 'request').body).toContain('every listing about me');
  });
  it('explains jurisdiction only outside the EU', () => {
    expect(letter(eu, p, 'en', 'request').body).not.toContain('Article 3(2)');
    expect(letter(us, p, 'en', 'request').body).toContain('Article 3(2)');
  });
  it('names the remedies, not threats', () => {
    const b = letter(eu, p, 'it', 'request').body;
    expect(b).toContain('art. 77');
    expect(b).toContain('art. 82');
  });
  it('dates the reminder', () => {
    const m = letter(eu, p, 'it', 'reminder', new Date(2026, 0, 5).getTime());
    expect(m.subject).toMatch(/^SOLLECITO/);
    expect(m.body).toContain('5 gennaio 2026');
  });
  it('works for every broker in the catalog', () => {
    for (const b of BROKERS) for (const l of ['it', 'en'] as const) expect(letter(b, p, l, 'request').body.length).toBeGreaterThan(500);
  });
  it('trims and skips blank identification fields', () => {
    expect(identification({ ...p, city: '  ', job: ' Designer ' }, 'en')).toContain('- Job title and company: Designer');
  });
});
