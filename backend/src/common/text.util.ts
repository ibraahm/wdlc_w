/** Splits a comma-separated column ("FL, ga,") into trimmed, upper-cased entries. */
export const csvList = (value?: string | null): string[] =>
  (value ?? '').split(',').map((s) => s.trim().toUpperCase()).filter(Boolean);

/** Lower-case, hyphen-separated form of free text, safe for filenames and URL slugs. */
export const slug = (text: string): string =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/** The UTC calendar date, "2026-01-05". */
export const isoDate = (d: Date): string => d.toISOString().slice(0, 10);

/** How a person is named on records they produced: their name, else their email. */
export const displayName = (person?: { name?: string | null; email?: string | null } | null): string | null =>
  person?.name || person?.email || null;
