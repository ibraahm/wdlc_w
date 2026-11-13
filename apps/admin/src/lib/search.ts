type Part = string | null | undefined;

/**
 * The text filter behind the list search boxes: case-insensitive "contains"
 * over the given fields of a row. An empty query matches every row.
 */
export function searchMatcher(query: string): (...parts: Part[]) => boolean {
  const q = query.trim().toLowerCase();
  return (...parts) => !q || parts.filter(Boolean).join(' ').toLowerCase().includes(q);
}
