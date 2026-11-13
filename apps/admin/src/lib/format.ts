// Shared date and time formats. Screens with a one-off format still format inline.

const SHORT_DATE = { year: 'numeric', month: 'short', day: 'numeric' } as const;

/** "Jan 5, 2026" in the viewer's time zone - for moments in time (created, signed, reviewed). */
export function formatDate(value?: string | null): string | null {
  return value ? new Date(value).toLocaleDateString('en-US', SHORT_DATE) : null;
}

// Date-only values (document expiry, received dates, the next review due) are
// stored as UTC midnight. Formatting them in the viewer's zone would show the
// previous day anywhere west of Greenwich, so they are always read in UTC.
/** "Jan 5, 2026" for a calendar date that has no time of day. */
export function formatDateOnly(value?: string | null): string | null {
  return value ? new Date(`${value.slice(0, 10)}T00:00:00Z`).toLocaleDateString('en-US', { ...SHORT_DATE, timeZone: 'UTC' }) : null;
}

/** Date in the browser's own numeric style, e.g. "1/5/2026". */
export function formatNumericDate(value: string): string {
  return new Date(value).toLocaleDateString();
}

/** "Jan 5, 2026, 03:07 PM" in the viewer's time zone. */
export function formatShortDateTime(value: string): string {
  return new Date(value).toLocaleString('en-US', { ...SHORT_DATE, hour: '2-digit', minute: '2-digit' });
}

/** Date and time in the browser's own style. */
export function formatDateTime(value?: string | null): string | null {
  return value ? new Date(value).toLocaleString() : null;
}

/** "just now", "5m ago", "3h ago", "2d ago". */
export function timeAgo(iso: string): string {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

/** Today's date in UTC as `YYYY-MM-DD`. */
export const todayIso = () => new Date().toISOString().slice(0, 10);
