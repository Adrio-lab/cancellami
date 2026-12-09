import type { LangChoice, Profile, RequestRecord, SendMode } from './types';

export const SAVE_KEY = 'cancellami';

export const EMPTY_PROFILE: Profile = {
  name: '', otherNames: '', emails: [], phones: [], address: '', city: '',
  previousAddresses: '', birthDate: '', job: '', adId: '',
};

/** Everything the page keeps in this browser. `v` lets a later version convert an older save. */
export interface Saved {
  v: 1;
  intro: boolean;
  step: number;
  profile: Profile;
  mode: SendMode;
  lang: LangChoice;
  requests: Record<string, RequestRecord>;
  /** brokers the visitor chose not to write to */
  excluded: string[];
  /** last time the visitor saved a backup file */
  backedUpAt?: number;
}

export const DEFAULT_SAVED: Saved = { v: 1, intro: true, step: 0, profile: EMPTY_PROFILE, mode: 'hide-my-email', lang: 'auto', requests: {}, excluded: [] };

export const STEPS = ['I tuoi dati', 'Come invii', 'Richieste', 'Al sicuro', 'Registro'] as const;
export const REGISTER_STEP = STEPS.length - 1;
export const SAFE_STEP = STEPS.length - 2;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const isEmail = (s: string) => EMAIL.test(s.trim());

/** Enough to find someone in a broker's files: a name and at least one valid email. */
export const profileReady = (p: Profile) => p.name.trim().length > 1 && p.emails.some(isEmail);

/** Reads a save of any shape without trusting it: unknown or broken fields fall back to the defaults. */
export function loadSaved(raw: unknown): Saved {
  if (!raw || typeof raw !== 'object') return structuredClone(DEFAULT_SAVED);
  const r = raw as Partial<Saved>;
  const p = { ...EMPTY_PROFILE, ...(typeof r.profile === 'object' ? r.profile : {}) };
  p.emails = Array.isArray(p.emails) ? p.emails.filter((e) => typeof e === 'string') : [];
  p.phones = Array.isArray(p.phones) ? p.phones.filter((e) => typeof e === 'string') : [];
  const s: Saved = {
    v: 1,
    intro: r.intro !== false,
    step: Number.isInteger(r.step) ? Math.min(Math.max(r.step!, 0), STEPS.length - 1) : 0,
    profile: p,
    mode: r.mode === 'mail-app' || r.mode === 'gmail' ? r.mode : 'hide-my-email',
    lang: r.lang === 'it' || r.lang === 'en' ? r.lang : 'auto',
    requests: r.requests && typeof r.requests === 'object' ? r.requests : {},
    excluded: Array.isArray(r.excluded) ? r.excluded.filter((e) => typeof e === 'string') : [],
    ...(typeof r.backedUpAt === 'number' ? { backedUpAt: r.backedUpAt } : {}),
  };
  // no profile, no requests: the steps after the first one cannot be shown
  if (!profileReady(s.profile)) s.step = 0;
  return s;
}
