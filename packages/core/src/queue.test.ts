import { describe, expect, it } from 'vitest';
import { BROKERS } from './catalog';
import { DEFAULT_SAVED } from './profile';
import { mailFor, nextTodo, reportUrl, todo } from './queue';

const s = { ...DEFAULT_SAVED, profile: { ...DEFAULT_SAVED.profile, name: 'Ada', emails: ['ada@example.com'] } };
const [a, b, c] = BROKERS;

describe('queue', () => {
  it('skips sent and excluded brokers', () => {
    const t = todo(BROKERS, { requests: { [a.id]: { sentAt: 1 } }, excluded: [b.id] }, 2);
    expect(t[0].id).toBe(c.id);
    expect(t.length).toBe(BROKERS.length - 2);
  });
  it('moves on after the current one and wraps round', () => {
    expect(nextTodo(BROKERS, s, 0, a.id)?.id).toBe(b.id);
    expect(nextTodo(BROKERS, s, 0, BROKERS.at(-1)!.id)?.id).toBe(a.id);
  });
  it('writes in the chosen language', () => {
    const eu = BROKERS.find((x) => x.region === 'EU')!;
    expect(mailFor(eu, s, 'request').body).toContain('Spett.le');
    expect(mailFor(eu, { ...s, lang: 'en' }, 'request').body).toContain('Dear');
  });
  it('reports a broker without personal data', () => {
    expect(reportUrl(a)).toContain(a.id);
    expect(reportUrl(a)).not.toContain('ada');
  });
});
