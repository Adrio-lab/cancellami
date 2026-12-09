import { describe, expect, it } from 'vitest';
import { daysBetween, statusOf } from './status';

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime();

describe('statusOf', () => {
  it('is todo before sending', () => expect(statusOf(undefined, at(2026, 1, 1)).state).toBe('todo'));
  it('counts 30 days from sending', () => {
    expect(statusOf({ sentAt: at(2026, 1, 1) }, at(2026, 1, 2))).toEqual({ state: 'waiting', daysLeft: 29 });
    expect(statusOf({ sentAt: at(2026, 1, 1) }, at(2026, 1, 31)).state).toBe('late');
  });
  it('gives 7 days after the reminder, then the complaint', () => {
    const r = { sentAt: at(2026, 1, 1), remindedAt: at(2026, 2, 3) };
    expect(statusOf(r, at(2026, 2, 4))).toEqual({ state: 'reminded', daysLeft: 6 });
    expect(statusOf(r, at(2026, 2, 10)).state).toBe('complaint');
  });
  it('closed wins', () => expect(statusOf({ sentAt: 1, closedAt: 2 }, at(2026, 6, 1)).state).toBe('closed'));
});

describe('daysBetween', () => {
  it('ignores daylight saving time', () => {
    expect(daysBetween(at(2026, 3, 28, 23), at(2026, 3, 30, 0))).toBe(2);
  });
  it('shows a reply newer than the last email, until the visitor picks the outcome', () => {
    const sentAt = at(2026, 1, 1), now = at(2026, 1, 5);
    expect(statusOf({ sentAt, reply: { at: at(2026, 1, 3), from: '', snippet: '' } }, now).state).toBe('answered');
    expect(statusOf({ sentAt, reply: { at: at(2026, 1, 3), from: '', snippet: '', bounced: true } }, now).state).toBe('bounced');
    expect(statusOf({ sentAt, closedAt: now, outcome: 'deleted', reply: { at: at(2026, 1, 3), from: '', snippet: '' } }, now).state).toBe('closed');
    // asked for a document: waiting again until a newer reply arrives
    const asked = { sentAt, outcome: 'asks-id' as const, outcomeAt: at(2026, 1, 4), reply: { at: at(2026, 1, 3), from: '', snippet: '' } };
    expect(statusOf(asked, now).state).toBe('waiting');
    expect(statusOf({ ...asked, reply: { ...asked.reply, at: at(2026, 1, 5) } }, now).state).toBe('answered');
    // a reply older than the reminder does not count
    expect(statusOf({ sentAt, remindedAt: at(2026, 1, 4), reply: { at: at(2026, 1, 3), from: '', snippet: '' } }, now).state).toBe('reminded');
  });
});
