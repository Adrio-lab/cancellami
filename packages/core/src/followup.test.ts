import { describe, expect, it } from 'vitest';
import { BROKERS } from './catalog';
import { complaintText, gmailSearchUrl, repeatIcs, replyDomains } from './followup';
import { EMPTY_PROFILE } from './profile';

const acx = BROKERS.find((b) => b.id === 'acxiom')!;

describe('follow-up', () => {
  it('finds reply domains from emails and form', () => {
    expect(replyDomains(acx)).toEqual(['acxiom.com']);
    for (const b of BROKERS) expect(replyDomains(b).length).toBeGreaterThan(0);
  });
  it('builds a Gmail search', () => {
    expect(decodeURIComponent(gmailSearchUrl(acx))).toContain('from:(acxiom.com)');
  });
  it('writes the complaint with the dates', () => {
    const t = complaintText(acx, { ...EMPTY_PROFILE, name: 'Ada Rossi', emails: ['ada@example.com'] }, { sentAt: new Date(2026, 0, 5).getTime(), remindedAt: new Date(2026, 1, 10).getTime() });
    expect(t).toContain('5 gennaio 2026');
    expect(t).toContain('10 febbraio 2026');
    expect(t).toContain('Acxiom');
  });
  it('puts the reminder six months later', () => {
    const ics = repeatIcs(new Date(2026, 11, 9));
    expect(ics).toContain('DTSTART;VALUE=DATE:20270609');
    expect(ics).toContain('DTEND;VALUE=DATE:20270610');
  });
});
