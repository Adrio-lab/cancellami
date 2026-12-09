/** Past this length (encoded) some mail apps cut a mailto: link: the page then leads with "Copia testo". */
export const MAILTO_MAX = 8000;

export interface Mail { to: string[]; subject: string; body: string }

export function mailtoUrl(m: Mail, bcc = false): string {
  const to = m.to.map(encodeURIComponent).join(',');
  const q = [bcc ? 'bcc=' + to : '', 'subject=' + encodeURIComponent(m.subject), 'body=' + encodeURIComponent(m.body)].filter(Boolean).join('&');
  return 'mailto:' + (bcc ? '' : to) + '?' + q;
}

export const fitsMailto = (m: Mail) => mailtoUrl(m).length <= MAILTO_MAX;
