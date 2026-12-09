import data from './brokers.json';
import type { Broker, Category, Region } from './types';

export const BROKERS: readonly Broker[] = data as Broker[];

export const CATEGORY_LABEL: Record<Category, string> = {
  marketing: 'Marketing',
  adtech: 'Pubblicità online',
  b2b: 'Database aziendali',
  people: 'Ricerca persone',
  credit: 'Credito',
  face: 'Ricerca per volto',
};

export const REGION_LABEL: Record<Region, string> = { EU: 'UE', US: 'USA', UK: 'Regno Unito', Global: 'Globale' };

/** EU brokers get Italian by default, everyone else English. */
export const langFor = (b: Broker, choice: 'auto' | 'it' | 'en') => (choice === 'auto' ? (b.region === 'EU' ? 'it' : 'en') : choice);
