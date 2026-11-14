import { company } from './company';
import { countryFacts } from './country-facts';
import type { Corridor } from './corridors';

// Groups corridors by world region (from country-facts) for the /send-money
// directory and the regional landing pages. Our key markets lead their group.

export type RegionKey = 'east-africa' | 'africa' | 'middle-east' | 'asia' | 'europe' | 'americas' | 'oceania' | 'other';

const BUCKET_LABEL: Record<RegionKey, string> = {
  'east-africa': 'East Africa & the Horn of Africa',
  africa: 'Rest of Africa',
  'middle-east': 'Middle East',
  asia: 'Asia',
  europe: 'Europe',
  americas: 'Americas',
  oceania: 'Oceania',
  other: 'Other countries',
};
const ORDER: RegionKey[] = ['east-africa', 'africa', 'middle-east', 'asia', 'europe', 'americas', 'oceania', 'other'];

// Somalia and Kenya are our main markets, then the rest of the Horn.
const KEY_MARKETS = ['Somalia', 'Kenya', 'Ethiopia', 'Djibouti'];

function regionOf(c: Pick<Corridor, 'name'>): RegionKey {
  const r = countryFacts(c.name)?.region ?? '';
  if (r === 'East Africa' || r === 'the Horn of Africa') return 'east-africa';
  if (/Africa/.test(r)) return 'africa';
  if (/Middle East/.test(r)) return 'middle-east';
  if (/Asia/.test(r)) return 'asia';
  if (r === 'Europe') return 'europe';
  if (/America|Caribbean/.test(r)) return 'americas';
  if (r === 'Oceania') return 'oceania';
  return 'other';
}

function keyFirst<T extends { name: string }>(list: T[]): T[] {
  const rank = (n: string) => {
    const i = KEY_MARKETS.indexOf(n);
    return i === -1 ? KEY_MARKETS.length : i;
  };
  return [...list].sort((a, b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name));
}

/** Corridors grouped by region, in display order; empty groups dropped. */
export function groupByRegion<T extends Corridor>(corridors: T[]): { key: RegionKey; label: string; items: T[] }[] {
  return ORDER.map((key) => ({ key, label: BUCKET_LABEL[key], items: keyFirst(corridors.filter((c) => regionOf(c) === key)) }))
    .filter((g) => g.items.length > 0);
}

/** Regional landing pages under /send-money/<slug>. */
export const REGION_PAGES = {
  'east-africa': {
    name: 'East Africa',
    match: (c: Corridor) => regionOf(c) === 'east-africa',
    intro:
      `Send money from the United States to Somalia, Kenya and across East Africa and the Horn of Africa with World Direct Link, a licensed U.S. money transmitter serving customers since ${company.foundedYear}.`,
  },
  africa: {
    name: 'Africa',
    match: (c: Corridor) => regionOf(c) === 'east-africa' || regionOf(c) === 'africa',
    intro:
      `Send money from the United States to East, West, Central, North and Southern Africa with World Direct Link, a licensed U.S. money transmitter serving customers since ${company.foundedYear}.`,
  },
} as const;

export type RegionPageSlug = keyof typeof REGION_PAGES;

export function regionCorridors<T extends Corridor>(slug: RegionPageSlug, corridors: T[]): T[] {
  return keyFirst(corridors.filter(REGION_PAGES[slug].match));
}
