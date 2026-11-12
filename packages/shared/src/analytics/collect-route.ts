import { NextRequest, NextResponse } from 'next/server';
import { clientIp } from '../http/client-ip';

// Edge geo headers forwarded verbatim so the backend can resolve the country.
const GEO_HEADERS = [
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

type CollectOptions = {
  /** Which app the page view belongs to, as the backend's analytics reports name it. */
  portal: 'web' | 'admin';
  backendUrl: (path: string) => string;
  /** Must match ANALYTICS_INGEST_KEY in the backend. */
  ingestKey: string | undefined;
};

/**
 * Same-origin sink for the page-view beacon. Runs server-side so it can read
 * the edge/CDN geo headers and the real client IP, then forwards a compact
 * event to the backend analytics collector (authenticated by a shared ingest
 * key). The browser never talks to the backend directly and no secret is exposed.
 */
export function createCollectHandler({ portal, backendUrl, ingestKey }: CollectOptions) {
  return async function POST(req: NextRequest): Promise<NextResponse> {
    let payload: { path?: unknown; referrer?: unknown } = {};
    try {
      payload = await req.json();
    } catch {
      /* sendBeacon may deliver an empty body */
    }
    const path = typeof payload.path === 'string' ? payload.path : '/';
    const referrer = typeof payload.referrer === 'string' ? payload.referrer : undefined;

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (ingestKey) headers['x-analytics-key'] = ingestKey;
    for (const name of GEO_HEADERS) {
      const v = req.headers.get(name);
      if (v) headers[name] = v;
    }
    const ua = req.headers.get('user-agent');
    if (ua) headers['user-agent'] = ua;
    const ip = clientIp(req);
    if (ip) headers['x-visitor-ip'] = ip;

    try {
      await fetch(backendUrl('/analytics/collect'), {
        method: 'POST',
        headers,
        body: JSON.stringify({ portal, path, referrer }),
      });
    } catch {
      /* never surface analytics failures to the visitor */
    }
    return new NextResponse(null, { status: 204 });
  };
}
