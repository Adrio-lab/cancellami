import { describe, expect, it } from 'vitest';
import { mailtoUrl } from './mailto';

describe('mailtoUrl', () => {
  it('encodes recipients, subject and body', () => {
    const u = mailtoUrl({ to: ['a@x.com', 'b@y.com'], subject: 'Oggetto & co', body: 'riga 1\nriga 2' });
    expect(u).toBe('mailto:a%40x.com,b%40y.com?subject=Oggetto%20%26%20co&body=riga%201%0Ariga%202');
  });
  it('puts everyone in bcc when asked', () => {
    expect(mailtoUrl({ to: ['a@x.com'], subject: 's', body: 'b' }, true)).toMatch(/^mailto:\?bcc=a%40x\.com&/);
  });
});
