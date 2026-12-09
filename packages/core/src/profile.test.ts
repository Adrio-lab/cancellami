import { describe, expect, it } from 'vitest';
import { DEFAULT_SAVED, loadSaved, profileReady } from './profile';

describe('loadSaved', () => {
  it('falls back on garbage', () => {
    expect(loadSaved(null)).toEqual(DEFAULT_SAVED);
    expect(loadSaved('x')).toEqual(DEFAULT_SAVED);
  });
  it('keeps a good save and clamps the step', () => {
    const s = loadSaved({ step: 9, intro: false, profile: { name: 'Ada Lovelace', emails: ['ada@example.com'] }, mode: 'mail-app' });
    expect(s.step).toBe(3);
    expect(s.mode).toBe('mail-app');
    expect(s.profile.phones).toEqual([]);
  });
  it('sends an incomplete profile back to step 1', () => {
    expect(loadSaved({ step: 2, profile: { name: 'Ada' } }).step).toBe(0);
  });
});

describe('profileReady', () => {
  it('needs a name and a valid email', () => {
    expect(profileReady({ ...DEFAULT_SAVED.profile, name: 'Ada', emails: ['nope'] })).toBe(false);
    expect(profileReady({ ...DEFAULT_SAVED.profile, name: 'Ada', emails: ['ada@example.com'] })).toBe(true);
  });
});
