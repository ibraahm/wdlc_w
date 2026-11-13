import { NextRequest, NextResponse } from 'next/server';
import { clientIpHeaders } from '../http/client-ip';

const UNAVAILABLE = { error: 'Verification question unavailable' };

type ChallengeRouteOptions = { backendUrl: (path: string) => string };

function logFailure(path: string, reason: unknown): void {
  console.error(`[backend] ${path} failed: ${reason instanceof Error ? reason.message : String(reason)}`);
}

/** Relays a fresh challenge from the backend, which rate-limits by the visitor's IP. */
export function createChallengeHandler({ backendUrl }: ChallengeRouteOptions) {
  return async function GET(req: NextRequest): Promise<NextResponse> {
    const context = req.nextUrl.searchParams.get('context') || 'default';
    const path = `/human-verification/challenge?context=${encodeURIComponent(context)}`;
    try {
      const res = await fetch(backendUrl(path), { cache: 'no-store', headers: clientIpHeaders(req) });
      if (!res.ok) {
        logFailure(path, `HTTP ${res.status}`);
        return NextResponse.json(UNAVAILABLE, { status: res.status });
      }
      const text = await res.text();
      let data: Record<string, unknown> = {};
      try { data = text ? JSON.parse(text) : {}; } catch { logFailure(path, 'non-JSON response'); }
      return NextResponse.json(data);
    } catch (err) {
      logFailure(path, err);
      return NextResponse.json(UNAVAILABLE, { status: 503 });
    }
  };
}
