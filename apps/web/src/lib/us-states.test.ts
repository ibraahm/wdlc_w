import { describe, expect, it } from 'vitest';
import { stateSlug, usState } from './us-states';

describe('stateSlug', () => {
  it('lowercases and hyphenates', () => {
    expect(stateSlug('New York')).toBe('new-york');
    expect(stateSlug('District of Columbia')).toBe('district-of-columbia');
    expect(stateSlug('Minnesota')).toBe('minnesota');
  });
});

describe('usState', () => {
  const minnesota = { code: 'MN', name: 'Minnesota', slug: 'minnesota' };

  it.each(['MN', 'mn', 'Minnesota', 'MINNESOTA', ' minnesota '])('finds Minnesota from %j', (value) => {
    expect(usState(value)).toEqual(minnesota);
  });

  it('finds a multi-word state from its URL slug', () => {
    expect(usState('north-carolina')).toEqual({ code: 'NC', name: 'North Carolina', slug: 'north-carolina' });
    expect(usState('North Carolina')?.slug).toBe('north-carolina');
  });

  it('round-trips every slug it produces', () => {
    for (const code of ['AL', 'DC', 'NH', 'NY', 'WV', 'WY']) {
      const state = usState(code)!;
      expect(usState(state.slug)).toBe(state);
      expect(usState(state.name)).toBe(state);
    }
  });

  it('returns null for anything that is not a state', () => {
    for (const value of ['ZZ', 'Ontario', '', null, undefined]) expect(usState(value)).toBeNull();
  });
});
