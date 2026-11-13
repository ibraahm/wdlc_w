import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { NetworkCountry } from './network';

const network = vi.hoisted(() => ({ countries: [] as unknown[], sendMoneyEnabled: true }));
vi.mock('./cms', () => ({ getCmsNetworkCountries: async () => network.countries }));
vi.mock('./send-money-config', () => ({ getSendMoneyConfig: async () => ({ enabled: network.sendMoneyEnabled }) }));

import { getCorridor, getCorridors, getKeyCorridors } from './corridors';
import { groupByRegion, regionCorridors } from './regions';

const country = (name: string, extra: Partial<NetworkCountry> = {}) =>
  ({ id: name, name, payoutTypes: [], active: true, ...extra }) as unknown as NetworkCountry;

const slugsFor = async (...names: string[]) => {
  network.countries = names.map((n) => country(n));
  return (await getCorridors()).map((c) => c.slug);
};

beforeEach(() => {
  network.countries = [];
  network.sendMoneyEnabled = true;
});

describe('corridor slugs', () => {
  it('names both ends of the corridor', async () => {
    expect(await slugsFor('Somalia')).toEqual(['usa-to-somalia']);
  });

  it('strips accents and punctuation', async () => {
    expect(await slugsFor("Côte d'Ivoire")).toEqual(['usa-to-cote-d-ivoire']);
    expect(await slugsFor('São Tomé & Príncipe')).toEqual(['usa-to-sao-tome-principe']);
    expect(await slugsFor(' South  Sudan ')).toEqual(['usa-to-south-sudan']);
  });

  it('keeps the first of two names that slugify alike', async () => {
    network.countries = [country('Congo', { id: 'first' }), country('Congo.', { id: 'second' })];
    const corridors = await getCorridors();
    expect(corridors.map((c) => c.slug)).toEqual(['usa-to-congo']);
    expect(corridors[0].id).toBe('first');
  });

  it('leaves out the origin country, hidden countries and names with no letters', async () => {
    network.countries = [country('United States'), country('Kenya', { active: false }), country('---'), country('Djibouti')];
    expect((await getCorridors()).map((c) => c.slug)).toEqual(['usa-to-djibouti']);
  });

  it('sorts by the name shown', async () => {
    expect(await slugsFor('Somalia', 'Djibouti', 'Kenya')).toEqual(['usa-to-djibouti', 'usa-to-kenya', 'usa-to-somalia']);
  });

  it('finds a corridor by its slug only', async () => {
    network.countries = [country('Kenya')];
    expect((await getCorridor('usa-to-kenya'))?.name).toBe('Kenya');
    expect(await getCorridor('kenya')).toBeNull();
  });
});

describe('regions', () => {
  const corridors = async () => {
    network.countries = ['Uganda', 'Kenya', 'Ghana', 'Somalia', 'Ethiopia', 'India'].map((n) => country(n));
    return getCorridors();
  };

  it('puts the key markets first on the East Africa page, the rest by name', async () => {
    expect(regionCorridors('east-africa', await corridors()).map((c) => c.name)).toEqual(['Somalia', 'Kenya', 'Ethiopia', 'Uganda']);
  });

  it('includes East Africa in the Africa page and nothing from elsewhere', async () => {
    expect(regionCorridors('africa', await corridors()).map((c) => c.name)).toEqual(['Somalia', 'Kenya', 'Ethiopia', 'Ghana', 'Uganda']);
  });

  it('groups each corridor once, dropping empty regions', async () => {
    const groups = groupByRegion(await corridors());
    expect(groups.map((g) => g.key)).toEqual(['east-africa', 'africa', 'asia']);
    expect(groups.flatMap((g) => g.items)).toHaveLength(6);
  });
});

describe('key corridors', () => {
  it('are the first six East Africa corridors, and none while Send Money is off', async () => {
    network.countries = ['Somalia', 'Kenya', 'Ethiopia', 'Djibouti', 'Uganda', 'Tanzania', 'Rwanda', 'Ghana'].map((n) => country(n));
    const key = await getKeyCorridors();
    expect(key).toHaveLength(6);
    expect(key.slice(0, 4).map((c) => c.name)).toEqual(['Somalia', 'Kenya', 'Ethiopia', 'Djibouti']);
    expect(key.map((c) => c.name)).not.toContain('Ghana');
    network.sendMoneyEnabled = false;
    expect(await getKeyCorridors()).toEqual([]);
  });
});
