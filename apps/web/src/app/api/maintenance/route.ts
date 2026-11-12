import { NextRequest, NextResponse } from 'next/server';
import { MAINTENANCE_ACTIONS } from '@wdlc/shared/public-site/maintenance';
import { company } from '@/lib/company';
import { IS_PROD } from '@/lib/env';
import { BYPASS_COOKIE, BYPASS_DAYS, VIEWING_COOKIE } from '@/lib/maintenance-cookies';
import { bypassToken, constantTimeEqual, loadConfig, maintenanceHtml, maintenancePassword } from '@/lib/maintenance';

// Team unlock for maintenance mode (see lib/maintenance.ts). POST with the
// password sets the bypass cookie; ?lock=1 clears it; ?preview=1 shows the
// notice as visitors see it, from the saved settings (never from the URL, so a
// crafted link can't put words on our domain).
export const dynamic = 'force-dynamic';

function safeNext(raw: unknown): string {
  const s = typeof raw === 'string' ? raw : '/';
  return s.startsWith('/') && !s.startsWith('//') ? s : '/';
}

export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null);
  const next = safeNext(form?.get('next'));
  const password = maintenancePassword();
  const given = form?.get('password');
  if (!password || typeof given !== 'string' || !constantTimeEqual(given, password)) {
    // Slow down guessing.
    await new Promise((r) => setTimeout(r, 1000));
    return new NextResponse(
      maintenanceHtml({ email: company.email, phone: company.tollFree, canUnlock: !!password, error: true, next, config: await loadConfig() }),
      { status: 401, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } },
    );
  }
  const exp = Date.now() + BYPASS_DAYS * 86_400_000;
  const res = NextResponse.redirect(new URL(next, req.url), 303);
  res.cookies.set(BYPASS_COOKIE, await bypassToken(password, exp), {
    httpOnly: true,
    sameSite: 'lax',
    secure: IS_PROD,
    path: '/',
    expires: new Date(exp),
  });
  return res;
}

export async function GET(req: NextRequest) {
  if (req.nextUrl.searchParams.get(MAINTENANCE_ACTIONS.preview)) {
    const config = await loadConfig(true);
    return new NextResponse(
      maintenanceHtml({ email: company.email, phone: company.tollFree, canUnlock: false, next: '/', config, preview: true }),
      { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } },
    );
  }
  // Any other GET goes home; the lock action first signs this browser out of the bypass.
  const res = NextResponse.redirect(new URL('/', req.url), 303);
  if (req.nextUrl.searchParams.get(MAINTENANCE_ACTIONS.lock)) {
    res.cookies.delete(BYPASS_COOKIE);
    res.cookies.delete(VIEWING_COOKIE);
  }
  return res;
}
