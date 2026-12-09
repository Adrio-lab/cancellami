import { describe, expect, it } from 'vitest';
import { BROKERS } from './catalog';
import { classifyReply, encodeHeader, rawMessage, replyQuery } from './gmail';

const fromB64url = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));

describe('rawMessage', () => {
  it('builds a UTF-8 message Gmail can send', () => {
    const raw = rawMessage({ to: ['dpo@x.eu'], subject: 'Richiesta – art. 17', body: 'Ciao è così\nriga 2' });
    expect(raw).not.toMatch(/[+/=]/);
    const mime = fromB64url(raw);
    expect(mime).toContain('To: dpo@x.eu\r\n');
    expect(mime).toContain('Subject: =?UTF-8?B?');
    const body = mime.split('\r\n\r\n')[1].replace(/\r\n/g, '');
    expect(new TextDecoder().decode(Uint8Array.from(atob(body), (c) => c.charCodeAt(0)))).toBe('Ciao è così\r\nriga 2');
  });
  it('leaves plain ASCII headers alone', () => expect(encodeHeader('Hello')).toBe('Hello'));
});

describe('replyQuery', () => {
  it('searches the broker domains from the day before sending', () => {
    const acx = BROKERS.find((b) => b.id === 'acxiom')!;
    expect(replyQuery(acx, new Date(2026, 11, 9, 12).getTime())).toBe('from:(acxiom.com) after:2026/12/8');
  });
});

describe('classifyReply', () => {
  it.each([
    ['Your personal data has been deleted from our systems.', 'deleted'],
    ['We have suppressed your record and you have been opted out.', 'deleted'],
    ['I suoi dati sono stati cancellati.', 'deleted'],
    ['To process your request, please verify your identity by sending a copy of your passport.', 'asks-id'],
    ['We could not find any records matching your details.', 'not-found'],
    ['Non risulta alcun dato a suo nome.', 'not-found'],
    ['We are unable to comply with your request.', 'refused'],
  ])('%s', (text, out) => expect(classifyReply(text)).toBe(out));
  it('says nothing about an automatic acknowledgement', () => expect(classifyReply('Thank you, we received your request.')).toBeUndefined());
});
