import { NextRequest, NextResponse } from 'next/server';
import { company } from '@/lib/site';
import { BYPASS_COOKIE, BYPASS_DAYS, VIEWING_COOKIE, bypassToken, loadConfig, maintenanceHtml, maintenancePassword } from '@/lib/maintenance';

// Team unlock for maintenance mode (see lib/maintenance.ts). POST with the
// password sets the bypass cookie; ?lock=1 clears it; ?preview=1 shows the
// notice as visitors see it, from the saved settings (never from the URL, so a
// crafted link can't put words on our domain).
export const dynamic = 'force-dynamic';

function safeNext(raw: unknown): string {
  const s = typeof raw === 'string' ? raw : '/';
  return s.startsWith('/') && !s.startsWith('//') ? s : '/';
}

function equal(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null);
  const next = safeNext(form?.get('next'));
  const password = maintenancePassword();
  const given = form?.get('password');
  if (!password || typeof given !== 'string' || !equal(given, password)) {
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
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: new Date(exp),
  });
  return res;
}

export async function GET(req: NextRequest) {
  if (req.nextUrl.searchParams.get('preview')) {
    const config = await loadConfig(true);
    return new NextResponse(
      maintenanceHtml({ email: company.email, phone: company.tollFree, canUnlock: false, next: '/', config, preview: true }),
      { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } },
    );
  }
  // /api/maintenance?lock=1 - sign this browser out of the bypass.
  const res = NextResponse.redirect(new URL('/', req.url), 303);
  if (req.nextUrl.searchParams.get('lock')) {
    res.cookies.delete(BYPASS_COOKIE);
    res.cookies.delete(VIEWING_COOKIE);
  }
  return res;
}
