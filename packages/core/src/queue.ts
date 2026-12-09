import { langFor } from './catalog';
import { letter, type Kind } from './letters';
import type { Mail } from './mailto';
import type { Saved } from './profile';
import { statusOf } from './status';
import type { Broker } from './types';

/** The email for one broker, in the language the visitor chose (or the broker's, on "auto"). */
export function mailFor(b: Broker, s: Pick<Saved, 'profile' | 'lang' | 'requests'>, kind: Kind): Mail {
  return letter(b, s.profile, langFor(b, s.lang), kind, s.requests[b.id]?.sentAt);
}

/** Brokers still to write to, in catalog order, skipping the excluded ones. */
export function todo(list: readonly Broker[], s: Pick<Saved, 'requests' | 'excluded'>, now: number): Broker[] {
  return list.filter((b) => !s.excluded.includes(b.id) && statusOf(s.requests[b.id], now).state === 'todo');
}

/** The next one after `after` (wrapping round), or the first. */
export function nextTodo(list: readonly Broker[], s: Pick<Saved, 'requests' | 'excluded'>, now: number, after?: string): Broker | undefined {
  const t = todo(list, s, now);
  if (!after) return t[0];
  const at = list.findIndex((b) => b.id === after);
  return t.find((b) => list.indexOf(b) > at) ?? t[0];
}

/** "Indirizzo sbagliato?": a GitHub issue that carries the broker's id and nothing about the visitor. */
export const reportUrl = (b: Broker) =>
  'https://github.com/Adrio-lab/cancellami/issues/new?' +
  new URLSearchParams({ title: `Indirizzo o modulo da correggere: ${b.name}`, body: `Broker: ${b.id}\n\nCosa non va (email tornata indietro, modulo rotto...):\n\n` }).toString();
