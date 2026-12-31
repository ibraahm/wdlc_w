// Which requests are for a page made in the admin console. Used by the
// middleware, which runs on the edge runtime: no Node imports here.
//
// The site's own pages are routes in app/us and app/company. A console-made
// page has no route of its own, so the middleware rewrites a request for a
// live one to app/site-page. It is done there rather than with a catch-all
// route so that an address nothing answers still gets the site's ordinary
// "Page not found" page, as a complete HTML document.

import { PAGES_API, type PublicPage } from '@wdlc/shared/pages/api';
import { PAGE_PATH_PATTERN, isReservedPath } from '@wdlc/shared/pages/paths';
import { backendUrl } from './backend';
import { routes } from './routes';

/** Where console-made pages are served from; never a public address. */
export const INTERNAL_PREFIX = '/site-page';

const builtInPaths = new Set<string>(Object.values(routes).map((r) => r.path));

/** Whether `path` is an address a console-made page could have: under a site, not a coded page, not a reserved one. */
export const couldBeCustomPage = (path: string) =>
  PAGE_PATH_PATTERN.test(path) && !builtInPaths.has(path) && !isReservedPath(path);

// The middleware cannot use Next's data cache, and the API allows each caller
// a limited number of requests a minute, so the list of live pages is kept in
// memory for a few seconds: a page published for the first time appears within
// that long. (Changes to a page that is already live show at once; those go
// through the tagged cache in lib/pages.ts.)
const TTL_MS = 5_000;
let cached: { live: Set<string>; at: number } | null = null;
let refreshing: Promise<Set<string>> | null = null;

async function refresh(): Promise<Set<string>> {
  try {
    const res = await fetch(backendUrl(PAGES_API.index), { cache: 'no-store', signal: AbortSignal.timeout(1500) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rows = (await res.json()) as PublicPage[];
    cached = { live: new Set(rows.filter((p) => !p.builtInKey && p.live).map((p) => p.path)), at: Date.now() };
  } catch {
    // The API is unreachable: keep serving what was live a moment ago, and ask again after the usual wait.
    cached = { live: cached?.live ?? new Set(), at: Date.now() };
  }
  return cached.live;
}

/** Whether a console-made page is live at `path` right now. */
export async function isLiveCustomPage(path: string): Promise<boolean> {
  if (!couldBeCustomPage(path)) return false;
  if (cached && Date.now() - cached.at < TTL_MS) return cached.live.has(path);
  refreshing ??= refresh().finally(() => { refreshing = null; });
  return (await refreshing).has(path);
}
