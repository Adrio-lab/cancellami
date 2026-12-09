/** What comes after sending: finding the answer, the complaint to the Garante, the reminder to repeat. */
import type { Broker, Profile, RequestRecord } from './types';

export const GARANTE_URL = 'https://www.garanteprivacy.it/diritti/come-agire-per-tutelare-i-tuoi-dati-personali/reclamo';

/** Domains a reply may come from: the privacy addresses' and the form's (without www). */
export function replyDomains(b: Broker): string[] {
  const d = b.emails.map((e) => e.split('@')[1].toLowerCase());
  if (b.form) {
    const host = new URL(b.form).hostname.toLowerCase().split('.');
    d.push(host.slice(-2).join('.'));
  }
  return [...new Set(d)];
}

/** Gmail on the web, already searching for messages from the broker. No permission needed. */
export const gmailSearchUrl = (b: Broker) =>
  'https://mail.google.com/mail/u/0/#search/' + encodeURIComponent(`from:(${replyDomains(b).join(' OR ')})`);

const it = (t?: number) => (t ? new Date(t).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }) : '…');

/** The body of a complaint (art. 77 GDPR), following the Garante's model, ready to paste. */
export function complaintText(b: Broker, p: Profile, r: RequestRecord): string {
  const contact = b.emails.length ? b.emails.join(', ') : b.form ?? '';
  return [
    'AL GARANTE PER LA PROTEZIONE DEI DATI PERSONALI',
    'Piazza Venezia 11, 00187 Roma',
    'Reclamo ex art. 77 del Regolamento (UE) 2016/679 e artt. da 140-bis a 143 del Codice in materia di protezione dei dati personali',
    `Il/La sottoscritto/a ${p.name}${p.city ? `, residente a ${p.city}` : ''}, email ${p.emails[0] ?? ''},`,
    `espone quanto segue.\n\nIl ${it(r.sentAt)} ha chiesto a ${b.name} (${contact}) la cancellazione dei propri dati personali ai sensi dell'art. 17 del Regolamento e si è opposto/a al loro trattamento per finalità di marketing e profilazione ai sensi dell'art. 21, chiedendo anche l'accesso ai dati ai sensi dell'art. 15.\n\nIl ${it(r.remindedAt)} ha inviato un sollecito. Ad oggi il titolare non ha fornito alcun riscontro, in violazione dell'art. 12, par. 3, del Regolamento, che impone di rispondere entro un mese.`,
    `Tutto ciò premesso, chiede al Garante di assumere nei confronti di ${b.name} ogni opportuno provvedimento e, in particolare, di ordinare la cancellazione dei dati personali che lo/la riguardano e di dare riscontro alla richiesta di accesso.`,
    'Allega: copia della richiesta, copia del sollecito, copia di un documento di identità.',
    `Luogo e data ____________\n\nFirma ____________`,
  ].join('\n\n');
}

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const ymd = (d: Date) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;

/** A calendar file: an all-day event in six months, to send the requests again. */
export function repeatIcs(from: Date, months = 6): string {
  const d = new Date(from.getFullYear(), from.getMonth() + months, from.getDate());
  const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//boostudio//Cancellami//IT', 'BEGIN:VEVENT',
    `UID:cancellami-${ymd(d)}@boostudio`, `DTSTAMP:${stamp(from)}`,
    `DTSTART;VALUE=DATE:${ymd(d)}`, `DTEND;VALUE=DATE:${ymd(next)}`,
    'SUMMARY:Cancellami: ripeti le richieste ai data broker',
    'DESCRIPTION:I broker ricomprano i dati: apri Cancellami e rimanda le richieste.',
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
}
