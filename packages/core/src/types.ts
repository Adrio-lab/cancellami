/** A data broker in the catalog (brokers.json). Kept in the repository, never written by the visitor's data. */
export type Region = 'EU' | 'US' | 'UK' | 'Global';
export type Category = 'marketing' | 'adtech' | 'b2b' | 'people' | 'credit' | 'face';

export interface Broker {
  id: string;
  name: string;
  region: Region;
  category: Category;
  /** privacy or DPO addresses; empty when the broker only accepts its web form */
  emails: string[];
  /** the broker's own opt-out or request form */
  form: string | null;
  note: string | null;
  /** last day someone checked the address or the form (YYYY-MM-DD) */
  verified: string;
}

/** What the visitor tells us about themselves. Lives only in their browser. */
export interface Profile {
  name: string;
  otherNames: string;
  emails: string[];
  phones: string[];
  address: string;
  city: string;
  previousAddresses: string;
  birthDate: string;
  job: string;
  adId: string;
}

export type Lang = 'it' | 'en';
export type LangChoice = 'auto' | Lang;
export type SendMode = 'hide-my-email' | 'mail-app' | 'gmail';

/** One broker's request, as the visitor's register keeps it. Times are ms since epoch. */
export interface RequestRecord {
  sentAt?: number;
  remindedAt?: number;
  /** the Hide My Email address Mail picked for this broker, if the visitor noted it */
  alias?: string;
  outcome?: 'deleted' | 'asks-id' | 'refused' | 'not-found';
  closedAt?: number;
}
