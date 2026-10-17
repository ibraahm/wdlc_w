import { NextRequest, NextResponse } from 'next/server';
import { company } from '@/lib/site';
import { BYPASS_COOKIE, OPEN_DURING_MAINTENANCE, isValidBypass, maintenanceHtml, maintenancePassword } from '@/lib/maintenance';

// Maintenance gate. Reads the admin `maintenanceMode` setting (cached briefly
// so it isn't fetched on every request) and, when on, answers with a 503
// notice - unless the page is one of the forms kept open, or the browser holds
// a valid team bypass cookie.
const API = process.env.API_URL || 'http://localhost:4000/api';
const TTL_MS = 15_000;
let cached: { on: boolean; at: number } | null = null;

async function maintenanceOn(): Promise<boolean> {
  if (cached && Date.now() - cached.at < TTL_MS) return cached.on;
  try {
    const res = await fetch(`${API}/cms/settings/public`, { cache: 'no-store', signal: AbortSignal.timeout(1500) });
    const rows = res.ok ? ((await res.json()) as { key: string; value: string }[]) : [];
    const raw = rows.find((r) => r.key === 'maintenanceMode')?.value;
    const on = raw === 'true' || raw === '"true"';
    cached = { on, at: Date.now() };
  } catch {
    // API unreachable: keep the last known state (or stay open).
    cached = { on: cached?.on ?? false, at: Date.now() };
  }
  return cached.on;
}

export async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;
  if (path === '/api/maintenance' || !(await maintenanceOn())) return NextResponse.next();
  if (OPEN_DURING_MAINTENANCE.some((p) => (p.endsWith('/') ? path.startsWith(p) : path === p || path.startsWith(`${p}/`)))) {
    return NextResponse.next();
  }
  const password = maintenancePassword();
  if (await isValidBypass(req.cookies.get(BYPASS_COOKIE)?.value, password)) {
    const res = NextResponse.next();
    res.headers.set('Cache-Control', 'private, no-store');
    return res;
  }
  // Internal API routes (beacons, geo) aren't pages - just stop them.
  if (path.startsWith('/api/')) return new NextResponse(null, { status: 503 });
  return new NextResponse(
    maintenanceHtml({ email: company.email, phone: company.tollFree, canUnlock: !!password, next: path + req.nextUrl.search }),
    { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': '1800' } },
  );
}

export const config = {
  // Pages only: skip Next's assets and any file with an extension.
  matcher: ['/((?!_next/|.*\\.[a-zA-Z0-9]+$).*)'],
};
