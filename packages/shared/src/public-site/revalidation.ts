// The admin tells the public site to drop a cached backend read at once
// instead of waiting out its ISR window: a POST to REVALIDATE_PATH on the web
// app carrying { tag } and, in REVALIDATE_TOKEN_HEADER, the REVALIDATE_SECRET
// both apps are configured with.

export const REVALIDATE_PATH = '/api/revalidate';
export const REVALIDATE_TOKEN_HEADER = 'x-revalidate-token';

/** The tags the web app puts on its cached backend reads. */
export const CACHE_TAGS = {
  /** Announcements, maintenance mode, feature switches, social links, Send Money copy. */
  settings: 'cms-settings',
  /** Network map, Send Money widget countries, hub and corridor pages. */
  network: 'cms-network',
} as const;

export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];
