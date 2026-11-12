/**
 * Decodes a JSON-in-text column. `fallback` stands in for an empty column; a
 * column holding malformed JSON throws.
 */
export function parseJsonColumn<T>(value: string | null | undefined, fallback: T): T {
  return value ? (JSON.parse(value) as T) : fallback;
}

/** As `parseJsonColumn`, but malformed JSON also yields `fallback`. */
export function parseJsonColumnLenient<T>(value: string | null | undefined, fallback: T): T {
  try {
    return parseJsonColumn(value, fallback);
  } catch {
    return fallback;
  }
}
