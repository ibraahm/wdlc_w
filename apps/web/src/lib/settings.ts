// Public site settings as the backend returns them: rows of { key, value }
// where value is serialized JSON. Shared by the CMS client and the maintenance
// gate so both read a setting the same way.

import { decodeSettingUnwrapped } from '@wdlc/shared/public-site/settings';

export type SettingRow = { key: string; value: string };

export function decodeSettings(rows: SettingRow[]): Record<string, unknown> {
  const map: Record<string, unknown> = {};
  for (const row of rows) map[row.key] = decodeSettingUnwrapped(row.value);
  return map;
}

/** An on/off setting, which may be stored as a boolean or as "true"/"false". */
export function settingFlag(value: unknown, fallback: boolean): boolean {
  if (value === true || value === 'true') return true;
  if (value === false || value === 'false') return false;
  return fallback;
}
