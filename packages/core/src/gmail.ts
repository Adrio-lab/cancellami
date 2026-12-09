/**
 * Gmail, pure parts: the raw message the Gmail API sends, the search for a broker's replies,
 * and a first guess at what a reply says. No network here.
 */
import { replyDomains } from './followup';
import type { Mail } from './mailto';
import type { Broker, Outcome } from './types';

const bytesToB64 = (bytes: Uint8Array) => {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
};
const utf8B64 = (s: string) => bytesToB64(new TextEncoder().encode(s));

/** A header value with accents, as mail headers need it (RFC 2047). */
export const encodeHeader = (s: string) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${utf8B64(s)}?=`);

/** The whole message, base64url, ready for users.messages.send. Gmail adds From itself. */
export function rawMessage(m: Mail): string {
  const body = utf8B64(m.body.replace(/\r?\n/g, '\r\n')).replace(/.{76}/g, '$&\r\n');
  const mime = [
    `To: ${m.to.join(', ')}`,
    `Subject: ${encodeHeader(m.subject)}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    body,
  ].join('\r\n');
  return utf8B64(mime).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Gmail search for messages from the broker since the request went out. */
export function replyQuery(b: Broker, since: number): string {
  const d = new Date(since - 86_400_000);
  return `from:(${replyDomains(b).join(' OR ')}) after:${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
}

const RULES: [Outcome, RegExp][] = [
  ['not-found', /\b(no records?|could not (find|locate)|unable to (find|locate|identify)|not (able to )?find any|do(es)? not (hold|have) any|non (abbiamo|risulta|risultano)|nessun dato)/i],
  ['asks-id', /\b(verify your identity|proof of identity|identity document|copy of (your )?(id|passport|driver)|documento d.identit|verificare la (sua|tua) identit)/i],
  ['refused', /\b(unable to comply|cannot comply|not able to comply|(we )?decline|reject(ed)?|non possiamo (accogliere|procedere)|rifiut)/i],
  ['deleted', /\b(has been (deleted|erased|removed|suppressed)|have (deleted|erased|removed|suppressed)|successfully (deleted|removed|processed)|opted out|(è|sono) stat[ie] (cancellat|rimoss)|abbiamo (cancellato|rimosso))/i],
];

/** What a reply probably says. Only a suggestion: the visitor confirms it. */
export function classifyReply(text: string): Outcome | undefined {
  return RULES.find(([, re]) => re.test(text))?.[0];
}
