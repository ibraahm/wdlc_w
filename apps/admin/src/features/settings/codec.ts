// How the console reads setting rows; values are decoded by the same decoder
// the public site uses, so both read a stored row the same way.
import { decodeSetting, settingFlag as flag } from '@wdlc/shared/public-site/settings';
import type { Setting } from './types';

function valueOf(settings: Setting[], key: string): unknown {
  const row = settings.find((s) => s.key === key);
  return row ? decodeSetting(row.value) : undefined;
}

export function settingText(settings: Setting[], key: string, fallback = ''): string {
  const value = valueOf(settings, key);
  return typeof value === 'string' ? value : fallback;
}

/** A structured value (an object or an array), as stored. */
export function settingJson(settings: Setting[], key: string): unknown {
  return valueOf(settings, key);
}

export function settingFlag(settings: Setting[], key: string, defaultValue: boolean): boolean {
  return flag(valueOf(settings, key), defaultValue);
}

/**
 * For the raw editor, which edits the stored encoding rather than reading the
 * value: a row holding one JSON string is edited as plain text and re-encoded
 * on save; anything else (numbers, booleans, objects, raw text) is edited raw.
 */
export function editableSetting(raw: string): { text: string; encode: (text: string) => string } {
  let stored: unknown;
  try { stored = JSON.parse(raw); } catch { stored = undefined; }
  return typeof stored === 'string'
    ? { text: stored, encode: (text) => JSON.stringify(text) }
    : { text: raw, encode: (text) => text };
}
