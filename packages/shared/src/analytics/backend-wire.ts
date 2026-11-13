// What a Next app sends the backend's analytics endpoints (/analytics/collect
// and /analytics/geo) alongside a visitor's request.

/** Carries ANALYTICS_INGEST_KEY. */
export const ANALYTICS_KEY_HEADER = 'x-analytics-key';
/** Carries the visitor's IP, since the backend only sees the Next server's. */
export const VISITOR_IP_HEADER = 'x-visitor-ip';

/** Headers in which an edge or CDN states the visitor's country. */
export const EDGE_COUNTRY_HEADERS = ['cf-ipcountry', 'x-vercel-ip-country', 'x-geo-country', 'x-country-code'];

/** Every edge geo header, forwarded verbatim so the backend can resolve the country. */
export const EDGE_GEO_HEADERS = [
  'cf-ipcountry',
  'cf-region',
  'cf-ipcity',
  'x-vercel-ip-country',
  'x-vercel-ip-country-region',
  'x-vercel-ip-city',
  'x-geo-country',
  'x-geo-region',
  'x-geo-city',
  'x-country-code',
];
