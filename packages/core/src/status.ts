import type { RequestRecord } from './types';

export const DAY = 86_400_000;
/** GDPR art. 12: one month to answer; we count 30 days */
export const ANSWER_DAYS = 30;
/** after the reminder */
export const REMINDER_DAYS = 7;

export type State = 'todo' | 'waiting' | 'answered' | 'bounced' | 'late' | 'reminded' | 'complaint' | 'closed';

export interface Status {
  state: State;
  /** whole days left before the current deadline (0 or less: expired) */
  daysLeft: number | null;
}

/** Local calendar days between two moments, so a deadline does not move with daylight saving time. */
export function daysBetween(from: number, to: number): number {
  const a = new Date(from), b = new Date(to);
  const da = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const db = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((db - da) / DAY);
}

export function statusOf(r: RequestRecord | undefined, now: number): Status {
  if (!r?.sentAt) return { state: 'todo', daysLeft: null };
  if (r.closedAt) return { state: 'closed', daysLeft: null };
  // a reply newer than the last thing sent: the visitor reads it and picks the outcome
  if (r.reply && r.reply.at >= (r.remindedAt ?? r.sentAt)) {
    if (r.reply.bounced) return { state: 'bounced', daysLeft: null };
    if (r.outcome !== 'asks-id' || r.reply.at > (r.outcomeAt ?? 0)) return { state: 'answered', daysLeft: null };
  }
  if (r.remindedAt) {
    const left = REMINDER_DAYS - daysBetween(r.remindedAt, now);
    return left > 0 ? { state: 'reminded', daysLeft: left } : { state: 'complaint', daysLeft: 0 };
  }
  const left = ANSWER_DAYS - daysBetween(r.sentAt, now);
  return left > 0 ? { state: 'waiting', daysLeft: left } : { state: 'late', daysLeft: 0 };
}
