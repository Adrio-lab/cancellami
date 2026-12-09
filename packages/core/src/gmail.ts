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

/** Words a broker's own name and domains go by in a sender: "liveramp.com" and "liveramp" (OneTrust and Zendesk send "LiveRamp Privacy <…@onetrust.com>"). */
export function replySenders(b: Broker): string[] {
  const out = replyDomains(b);
  for (const d of [...out]) {
    const brand = d.split('.')[0];
    if (brand.length >= 4) out.push(brand);
  }
  const first = b.name.toLowerCase().split(/[^a-z0-9]+/)[0];
  if (first.length >= 4) out.push(first);
  return [...new Set(out)];
}

/** Subject words of a reply to a privacy request (acknowledgements, tickets, verification), or our own letter quoted back. */
const ABOUT = 'subject:(privacy OR GDPR OR request OR richiesta OR erasure OR deletion OR delete OR cancellazione OR "data subject" OR DSAR OR verify OR verification OR ticket OR case OR opt) "Article 17" "art. 17"';

/** Gmail search for the broker's replies since the day before the request went out, newsletters left out. */
export function replyQuery(b: Broker, since: number): string {
  const d = new Date(since - 86_400_000);
  return `from:(${replySenders(b).join(' OR ')}) -in:sent -in:chats after:${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} {${ABOUT}}`;
}

/** An email that came back: wrong or dead address. */
export const isBounce = (from: string, text: string) =>
  /mailer-daemon|postmaster|mail delivery (subsystem|system)/i.test(from) ||
  /\b(address not found|delivery (has )?failed|undeliverable|could not be delivered|recipient address rejected|user unknown|mailbox unavailable|indirizzo non trovato|non (è stato|è) possibile recapitare)/i.test(text);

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
