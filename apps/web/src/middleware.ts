import { NextRequest, NextResponse } from 'next/server';
import { CANVAS_PATH, PREVIEW_PATH } from '@wdlc/shared/pages/canvas';
import { INTERNAL_PREFIX, isLiveCustomPage } from '@/lib/custom-pages';
import { isOpenDuringMaintenance } from '@/lib/routes';
import { BYPASS_COOKIE, VIEWING_COOKIE } from '@/lib/maintenance-cookies';
import { isValidBypass, loadConfig, maintenanceHtml, maintenancePassword, RETRY_AFTER_SECONDS } from '@/lib/maintenance';

/**
 * Lets the request through to its page. A page made in the admin console has
 * no route of its own, so a request for a live one is rewritten to the route
 * that serves them all (the visitor's address does not change).
 */
async function proceed(req: NextRequest, path: string): Promise<NextResponse> {
  return (await isLiveCustomPage(path)) ? NextResponse.rewrite(new URL(`${INTERNAL_PREFIX}${path}`, req.url)) : NextResponse.next();
}

// Maintenance gate. Reads the admin maintenance settings (cached briefly) and,
// when on, answers with a 503 notice - unless the page is one of the forms kept
// open, or the browser holds a valid team bypass cookie.
export async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;
  // API routes aren't pages: the forms kept open during maintenance load their
  // verification question and submit through them, so they always pass.
  if (path.startsWith('/api/')) return NextResponse.next();
  // Nor are the page builder's canvas and its draft previews pages of the
  // public site: the team keeps editing while the site is closed.
  if (path === CANVAS_PATH || path === PREVIEW_PATH) return NextResponse.next();
  // The route console-made pages are served from is not an address of its
  // own: asked for directly, it is as missing as any other unknown page.
  if (path === INTERNAL_PREFIX || path.startsWith(`${INTERNAL_PREFIX}/`)) return NextResponse.rewrite(new URL('/page-not-found', req.url));
  const cfg = await loadConfig();
  if (!cfg.on) {
    const res = await proceed(req, path);
    if (req.cookies.has(VIEWING_COOKIE)) res.cookies.delete(VIEWING_COOKIE);
    return res;
  }

  const password = maintenancePassword();
  const bypass = await isValidBypass(req.cookies.get(BYPASS_COOKIE)?.value, password);
  if (bypass || (cfg.formsOpen && isOpenDuringMaintenance(path))) {
    const res = await proceed(req, path);
    if (bypass) {
      // Lets the page remind the team that the public sees the notice.
      res.cookies.set(VIEWING_COOKIE, '1', { sameSite: 'lax', path: '/', maxAge: 300 });
      res.headers.set('Cache-Control', 'private, no-store');
    }
    return res;
  }
  return new NextResponse(
    maintenanceHtml({ canUnlock: !!password, next: path + req.nextUrl.search, config: cfg }),
    { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': String(RETRY_AFTER_SECONDS) } },
  );
}

export const config = {
  // Pages only: skip Next's assets and any file with an extension.
  matcher: ['/((?!_next/|.*\\.[a-zA-Z0-9]+$).*)'],
};
