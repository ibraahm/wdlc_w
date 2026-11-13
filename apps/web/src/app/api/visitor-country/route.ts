import { NextRequest, NextResponse } from 'next/server';
import { backendUrl } from '@/lib/backend';
import { ANALYTICS_KEY_HEADER, EDGE_COUNTRY_HEADERS, VISITOR_IP_HEADER } from '@wdlc/shared/analytics/backend-wire';
import { clientIp } from '@wdlc/shared/http/client-ip';
import { ANALYTICS_INGEST_KEY } from '@/lib/env';

// The visitor's country (ISO alpha-2, or null), used client-side to preselect
// their corridor and lead with facts about their market. Uses the edge geo
// header when there is one, otherwise asks the backend's offline GeoIP lookup.
// Nothing is stored.
export const dynamic = 'force-dynamic';

function reply(country: string | null) {
  return NextResponse.json({ country }, { headers: { 'Cache-Control': 'private, no-store' } });
}

export async function GET(req: NextRequest) {
  for (const name of EDGE_COUNTRY_HEADERS) {
    const v = req.headers.get(name)?.toUpperCase();
    if (v && /^[A-Z]{2}$/.test(v) && v !== 'XX' && v !== 'T1') return reply(v);
  }
  const headers: Record<string, string> = {};
  if (ANALYTICS_INGEST_KEY) headers[ANALYTICS_KEY_HEADER] = ANALYTICS_INGEST_KEY;
  const ip = clientIp(req);
  if (ip) headers[VISITOR_IP_HEADER] = ip;
  try {
    const res = await fetch(backendUrl('/analytics/geo'), { headers, cache: 'no-store', signal: AbortSignal.timeout(2000) });
    const data = res.ok ? await res.json() : null;
    return reply(typeof data?.country === 'string' ? data.country : null);
  } catch {
    return reply(null);
  }
}
