import { describe, expect, it } from 'vitest';
import { FEATURE_DEFAULTS, MAINTENANCE_DEFAULTS, decodeSetting, settingFlag } from './settings';

// A value as the backend stores it, and as an older admin save stored it.
const stored = (value: unknown) => JSON.stringify(value);
const storedTwice = (value: unknown) => JSON.stringify(JSON.stringify(value));

describe('decodeSetting', () => {
  it('decodes JSON values', () => {
    expect(decodeSetting(stored(true))).toBe(true);
    expect(decodeSetting(stored(30))).toBe(30);
    expect(decodeSetting(stored('Back soon'))).toBe('Back soon');
    expect(decodeSetting(stored([{ text: 'Notice' }]))).toEqual([{ text: 'Notice' }]);
  });

  it('unwraps a value that was JSON-encoded twice', () => {
    expect(decodeSetting(storedTwice(false))).toBe(false);
    expect(decodeSetting(storedTwice([{ text: 'Notice' }]))).toEqual([{ text: 'Notice' }]);
    expect(decodeSetting(storedTwice('Back soon'))).toBe('Back soon');
  });

  it('returns raw text from old seeds as it is', () => {
    expect(decodeSetting('Back soon')).toBe('Back soon');
    expect(decodeSetting('')).toBe('');
  });

  it('stops after two layers', () => {
    expect(decodeSetting(JSON.stringify(storedTwice(true)))).toBe('true');
  });
});

describe('settingFlag', () => {
  it.each([
    [true, true],
    [false, false],
    ['true', true],
    ['false', false],
    [' TRUE ', true],
    ['False', false],
  ])('reads %j as %j whatever the default', (value, expected) => {
    expect(settingFlag(value, true)).toBe(expected);
    expect(settingFlag(value, false)).toBe(expected);
  });

  it.each([undefined, null, '', 'yes', 'on', 1, 0, 'maybe', {}, []])('falls back to the default for %j', (value) => {
    expect(settingFlag(value, true)).toBe(true);
    expect(settingFlag(value, false)).toBe(false);
  });
});

describe('a stored switch reads the same however it was saved', () => {
  it.each([true, false])('%j', (value) => {
    for (const raw of [stored(value), storedTwice(value), stored(String(value)), String(value)]) {
      expect(settingFlag(decodeSetting(raw), !value), raw).toBe(value);
    }
  });

  it('maintenance stays off, and features stay on, for a row that is not a boolean', () => {
    const garbage = decodeSetting(stored('enabled'));
    expect(settingFlag(garbage, MAINTENANCE_DEFAULTS.on)).toBe(false);
    expect(settingFlag(garbage, FEATURE_DEFAULTS['feature.trustPage'])).toBe(true);
  });
});
