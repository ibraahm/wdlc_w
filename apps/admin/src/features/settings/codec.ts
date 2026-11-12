// How the console reads setting values. It decodes a value once, as stored
// (see decodeStoredSetting); the accessors below add their own leniency.
import { decodeStoredSetting as decodeSetting } from '@wdlc/shared/public-site/settings';
import type { Setting } from './types';

function valueOf(settings: Setting[], key: string): unknown {
  const row = settings.find((s) => s.key === key);
  return row ? decodeSetting(row.value) : undefined;
}

export function settingText(settings: Setting[], key: string, fallback = ''): string {
  const value = valueOf(settings, key);
  return typeof value === 'string' ? value : fallback;
}

/** On unless the stored value says false. */
export function settingFlag(settings: Setting[], key: string, fallback: boolean): boolean {
  const value = valueOf(settings, key);
  if (value === undefined) return fallback;
  return typeof value === 'string' ? value.trim().toLowerCase() !== 'false' : value !== false;
}

/** A structured value (object or array); also unwraps one an older save encoded twice. */
export function settingJson(settings: Setting[], key: string): unknown {
  const value = valueOf(settings, key);
  return typeof value === 'string' ? decodeSetting(value) : value;
}

/**
 * For the raw editor: a stored JSON string is edited as plain text and
 * re-encoded on save; anything else (numbers, booleans, objects) is edited raw.
 */
export function editableSetting(raw: string): { text: string; encode: (text: string) => string } {
  const value = decodeSetting(raw);
  return typeof value === 'string' && value !== raw
    ? { text: value, encode: (text) => JSON.stringify(text) }
    : { text: raw, encode: (text) => text };
}
