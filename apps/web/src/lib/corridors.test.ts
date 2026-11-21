import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { NetworkCountry } from './network';

const sendMoney = vi.hoisted(() => ({ enabled: true }));
vi.mock('./send-money-config', () => ({ getSendMoneyConfig: async () => ({ enabled: sendMoney.enabled }) }));

import { buildCorridors, getCorridor, getCorridors, getKeyCorridors } from './corridors';
import { PAYOUT_TYPES } from './network';
import { networkCountries } from './network-countries';
import { groupByRegion, regionCorridors } from './regions';

const country = (name: string, extra: Partial<NetworkCountry> = {}): NetworkCountry => ({ name, payoutTypes: [], ...extra });

const slugsFor = (...names: string[]) => buildCorridors(names.map((n) => country(n))).map((c) => c.slug);

beforeEach(() => {
  sendMoney.enabled = true;
});

describe('corridor slugs', () => {
  it('names both ends of the corridor', () => {
    expect(slugsFor('Somalia')).toEqual(['usa-to-somalia']);
  });

  it('strips accents and punctuation', () => {
    expect(slugsFor("Côte d'Ivoire")).toEqual(['usa-to-cote-d-ivoire']);
    expect(slugsFor('São Tomé & Príncipe')).toEqual(['usa-to-sao-tome-principe']);
    expect(slugsFor(' South  Sudan ')).toEqual(['usa-to-south-sudan']);
  });

  it('keeps the first of two names that slugify alike', () => {
    const corridors = buildCorridors([country('Congo', { payoutTypes: [PAYOUT_TYPES.cash] }), country('Congo.')]);
    expect(corridors.map((c) => c.slug)).toEqual(['usa-to-congo']);
    expect(corridors[0].payoutTypes).toEqual([PAYOUT_TYPES.cash]);
  });

  it('leaves out the origin country and names with no letters', () => {
    expect(slugsFor('United States', '---', 'Djibouti')).toEqual(['usa-to-djibouti']);
  });

  it('sorts by the name shown', () => {
    expect(slugsFor('Somalia', 'Djibouti', 'Kenya')).toEqual(['usa-to-djibouti', 'usa-to-kenya', 'usa-to-somalia']);
  });

  it('finds a corridor by its slug only', () => {
    expect(getCorridor('usa-to-kenya')?.name).toBe('Kenya');
    expect(getCorridor('kenya')).toBeNull();
  });
});

describe('regions', () => {
  const corridors = () => buildCorridors(['Uganda', 'Kenya', 'Ghana', 'Somalia', 'Ethiopia', 'India'].map((n) => country(n)));

  it('puts the key markets first on the East Africa page, the rest by name', () => {
    expect(regionCorridors('east-africa', corridors()).map((c) => c.name)).toEqual(['Somalia', 'Kenya', 'Ethiopia', 'Uganda']);
  });

  it('includes East Africa in the Africa page and nothing from elsewhere', () => {
    expect(regionCorridors('africa', corridors()).map((c) => c.name)).toEqual(['Somalia', 'Kenya', 'Ethiopia', 'Ghana', 'Uganda']);
  });

  it('groups each corridor once, dropping empty regions', () => {
    const groups = groupByRegion(corridors());
    expect(groups.map((g) => g.key)).toEqual(['east-africa', 'africa', 'asia']);
    expect(groups.flatMap((g) => g.items)).toHaveLength(6);
  });
});

describe('the network list', () => {
  it('gives every country but the origin its own corridor', () => {
    expect(getCorridors()).toHaveLength(networkCountries.length - 1);
    expect(getCorridors().map((c) => c.slug)).not.toContain('usa-to-united-states-of-america');
  });

  it('lists a payout method for every country', () => {
    for (const c of networkCountries) expect(c.payoutTypes.length, c.name).toBeGreaterThan(0);
  });
});

describe('key corridors', () => {
  it('are the first six East Africa corridors, and none while Send Money is off', async () => {
    const key = await getKeyCorridors();
    expect(key).toHaveLength(6);
    expect(key.slice(0, 3).map((c) => c.name)).toEqual(['Somalia', 'Kenya', 'Djibouti']);
    for (const c of key) expect(regionCorridors('east-africa', getCorridors())).toContain(c);
    sendMoney.enabled = false;
    expect(await getKeyCorridors()).toEqual([]);
  });
});
