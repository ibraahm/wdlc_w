/** Format an ISO date or timestamp as "Month D, YYYY" without timezone drift. */
export function formatDate(input: string): string {
  // Anchor at midday UTC so the calendar date never shifts across time zones.
  const d = /^\d{4}-\d{2}-\d{2}$/.test(input) ? new Date(`${input}T12:00:00Z`) : new Date(input);
  if (Number.isNaN(d.getTime())) return input;
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
}

/**
 * A news post's publish timestamp as "Month D, YYYY", in the server's time
 * zone (unlike formatDate, which pins the calendar date to UTC).
 */
export function formatPublishedDate(value?: string): string {
  return value
    ? new Date(value).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    : '';
}
