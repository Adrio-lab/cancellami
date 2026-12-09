import { describe, expect, it } from 'vitest';
import { BROKERS, CATEGORY_LABEL, REGION_LABEL } from './catalog';

describe('catalog', () => {
  it('has unique ids', () => {
    expect(new Set(BROKERS.map((b) => b.id)).size).toBe(BROKERS.length);
  });
  it.each(BROKERS.map((b) => [b.id, b] as const))('%s can be reached and is complete', (_, b) => {
    expect(b.emails.length > 0 || b.form !== null).toBe(true);
    for (const e of b.emails) expect(e).toMatch(/^[^\s@,]+@[^\s@,]+\.[a-z]{2,}$/i);
    if (b.form) expect(b.form).toMatch(/^https:\/\//);
    expect(CATEGORY_LABEL[b.category]).toBeTruthy();
    expect(REGION_LABEL[b.region]).toBeTruthy();
    expect(b.verified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
