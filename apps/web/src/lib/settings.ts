// Public site settings as the backend returns them: rows of { key, value }
// where value is serialized JSON. Shared by the CMS client and the maintenance
// gate so both read a setting the same way.

export type SettingRow = { key: string; value: string };

// Older admin saves double-encoded some values, so decode up to twice.
function decodeValue(raw: string): unknown {
  let v: unknown = raw;
  for (let i = 0; i < 2 && typeof v === 'string'; i++) {
    try { v = JSON.parse(v); } catch { break; }
  }
  return v;
}

export function decodeSettings(rows: SettingRow[]): Record<string, unknown> {
  const map: Record<string, unknown> = {};
  for (const row of rows) map[row.key] = decodeValue(row.value);
  return map;
}

/** An on/off setting, which may be stored as a boolean or as "true"/"false". */
export function settingFlag(value: unknown, fallback: boolean): boolean {
  if (value === true || value === 'true') return true;
  if (value === false || value === 'false') return false;
  return fallback;
}
