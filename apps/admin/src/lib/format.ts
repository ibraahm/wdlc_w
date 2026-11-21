// Shared date and time formats. Screens with a one-off format still format inline.

const SHORT_DATE = { year: 'numeric', month: 'short', day: 'numeric' } as const;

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
