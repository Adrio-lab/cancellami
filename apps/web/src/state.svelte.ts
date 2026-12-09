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
    // nothing worth keeping (a fresh start, or right after "Cancella tutto"): leave nothing behind
    const empty = app.intro && !app.profile.name && !app.profile.emails.length && !Object.keys(app.requests).length;
    if (empty) localStorage.removeItem(SAVE_KEY);
    else localStorage.setItem(SAVE_KEY, JSON.stringify($state.snapshot(app)));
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
export function markSent(id: string, kind: 'request' | 'reminder', alias?: string, threadId?: string) {
  const r = (app.requests[id] ??= {});
  const now = Date.now();
  if (kind === 'reminder') r.remindedAt = now;
  else {
    r.sentAt = now;
    delete r.remindedAt;
    delete r.closedAt;
    delete r.outcome;
    delete r.outcomeAt;
    delete r.reply;
  }
  if (alias?.trim()) r.alias = alias.trim();
  if (threadId) r.gmailThreadId = threadId;
}

/** "Ha risposto": every outcome but a request for a document closes the request. */
export function setOutcome(id: string, outcome: 'deleted' | 'asks-id' | 'refused' | 'not-found') {
  const r = (app.requests[id] ??= {});
  r.outcome = outcome;
  r.outcomeAt = Date.now();
  if (outcome === 'asks-id') delete r.closedAt;
  else r.closedAt = Date.now();
}

export function reopen(id: string) {
  const r = app.requests[id];
  if (!r) return;
  delete r.closedAt;
  delete r.outcome;
  delete r.outcomeAt;
}

/** Replaces everything with a backup; false if the text is not one. */
export function restore(text: string): boolean {
  try {
    const raw = JSON.parse(text);
    if (!raw || typeof raw !== 'object' || !('profile' in raw)) return false;
    Object.assign(app, loadSaved(raw), { intro: false });
    return true;
  } catch {
    return false;
  }
}

/** The backup as a file: one tap, lands in Downloads (or Files on iPhone). */
export function downloadBackup() {
  const day = new Date();
  const name = `cancellami-backup-${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}.json`;
  app.backedUpAt = Date.now();
  const url = URL.createObjectURL(new Blob([JSON.stringify($state.snapshot(app), null, 1)], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Reads a backup file chosen by the visitor. */
export async function restoreFile(file: File): Promise<boolean> {
  if (file.size > 2_000_000) return false;
  return restore(await file.text());
}
