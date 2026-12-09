/** Past this length (encoded) some mail apps cut a mailto: link: the page then leads with "Copia testo". */
export const MAILTO_MAX = 8000;

export interface Mail { to: string[]; subject: string; body: string }

export function mailtoUrl(m: Mail, bcc = false): string {
  const to = m.to.map(encodeURIComponent).join(',');
  const q = [bcc ? 'bcc=' + to : '', 'subject=' + encodeURIComponent(m.subject), 'body=' + encodeURIComponent(m.body)].filter(Boolean).join('&');
  return 'mailto:' + (bcc ? '' : to) + '?' + q;
}

/** Gmail on the web, compose window already filled in. */
export function gmailWebUrl(m: Mail): string {
  return 'https://mail.google.com/mail/?' + new URLSearchParams({ view: 'cm', fs: '1', to: m.to.join(','), su: m.subject, body: m.body }).toString();
}

/** The Gmail app on iPhone and iPad (its own link scheme: mailto: would open Apple Mail). */
export function gmailAppUrl(m: Mail): string {
  return 'googlegmail:///co?' + ['to=' + m.to.map(encodeURIComponent).join(','), 'subject=' + encodeURIComponent(m.subject), 'body=' + encodeURIComponent(m.body)].join('&');
}

export const fitsMailto = (m: Mail) => mailtoUrl(m).length <= MAILTO_MAX;
