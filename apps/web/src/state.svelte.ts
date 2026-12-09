/** Shared state of the path: landing screen, step, profile, send mode and the register (localStorage only). */
import { loadSaved, profileReady, SAVE_KEY, type Saved, STEPS } from '@cancellami/core';

export { STEPS };

function readSaved(): Saved {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return loadSaved(raw ? JSON.parse(raw) : null);
  } catch {
    return loadSaved(null);
  }
}

export const app = $state(readSaved());

export function save() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify($state.snapshot(app)));
  } catch {
    /* private windows may refuse: nothing to do */
  }
}

/** Moves to a step, never past step 1 while the profile is incomplete. */
export const go = (to: number) => {
  app.step = profileReady(app.profile) ? Math.min(Math.max(to, 0), STEPS.length - 1) : 0;
  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
};

/** "Cancella tutto": forgets everything in this browser. */
export function wipe() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    /* nothing to remove */
  }
  Object.assign(app, loadSaved(null));
}

/** Records that the email (or the form) went out. A reminder keeps the first sending date. */
export function markSent(id: string, kind: 'request' | 'reminder', alias?: string) {
  const r = (app.requests[id] ??= {});
  const now = Date.now();
  if (kind === 'reminder') r.remindedAt = now;
  else {
    r.sentAt = now;
    delete r.remindedAt;
    delete r.closedAt;
    delete r.outcome;
  }
  if (alias?.trim()) r.alias = alias.trim();
}
