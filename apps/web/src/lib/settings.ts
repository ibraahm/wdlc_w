// Public site settings as the backend returns them: rows of { key, value }
// where value is serialized JSON.

import { decodeSetting } from '@wdlc/shared/public-site/settings';

export type SettingRow = { key: string; value: string };

export function decodeSettings(rows: SettingRow[]): Record<string, unknown> {
  const map: Record<string, unknown> = {};
  for (const row of rows) map[row.key] = decodeSetting(row.value);
  return map;
}
