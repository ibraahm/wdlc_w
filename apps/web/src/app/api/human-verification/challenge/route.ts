import { NextRequest, NextResponse } from 'next/server';
import { backendUrl, logBackendFailure } from '@/lib/backend';
import { clientIpHeaders } from '@/lib/backend-proxy';

const UNAVAILABLE = { error: 'Verification question unavailable' };

export async function GET(req: NextRequest) {
  const context = req.nextUrl.searchParams.get('context') || 'default';
  const path = `/human-verification/challenge?context=${encodeURIComponent(context)}`;
  try {
    const res = await fetch(backendUrl(path), { cache: 'no-store', headers: clientIpHeaders(req) });
    if (!res.ok) {
      logBackendFailure(path, `HTTP ${res.status}`);
      return NextResponse.json(UNAVAILABLE, { status: res.status });
    }
    const text = await res.text();
    let data: Record<string, unknown> = {};
    try { data = text ? JSON.parse(text) : {}; } catch { logBackendFailure(path, 'non-JSON response'); }
    return NextResponse.json(data);
  } catch (err) {
    logBackendFailure(path, err);
    return NextResponse.json(UNAVAILABLE, { status: 503 });
  }
}
