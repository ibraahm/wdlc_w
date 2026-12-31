// The Pages screen lists two kinds of page as one list: the pages built into
// the website's code, and the pages made here. A built-in page the console has
// never touched has no row in the API; it shows as live, as shipped.

import { pageState, type AdminPage, type PageState } from '@wdlc/shared/pages/api';
import { BUILT_IN_PAGES, type BuiltInPage } from '@wdlc/shared/pages/built-in';
import { siteOfPath, type SiteId } from '@wdlc/shared/pages/paths';

export type PageRow = {
  /** Stable key for the list: the API id, or the built-in key before a row exists. */
  rowKey: string;
  id: string | null;
  builtIn: BuiltInPage | null;
  name: string;
  path: string;
  site: SiteId;
  state: PageState;
  /** A built-in page carrying blocks of its own instead of its coded design. */
  redesigned: boolean;
  /** Saved changes waiting to be published. */
  hasDraft: boolean;
  publishAt: string | null;
  seoTitle: string;
  seoDescription: string;
  noindex: boolean;
  updatedAt: string | null;
  updatedByName: string | null;
};

export const builtInRowKey = (key: string) => `builtin:${key}`;

export function pageRows(pages: AdminPage[], now = Date.now()): PageRow[] {
  const byKey = new Map(pages.filter((p) => p.builtInKey).map((p) => [p.builtInKey!, p]));
  const fromApi = (p: AdminPage, builtIn: BuiltInPage | null): PageRow => ({
    rowKey: builtIn ? builtInRowKey(builtIn.key) : p.id,
    id: p.id,
    builtIn,
    name: builtIn?.name ?? p.title,
    path: builtIn?.path ?? p.path,
    site: builtIn?.site ?? siteOfPath(p.path) ?? 'us',
    state: pageState(p, now),
    redesigned: !!builtIn && p.hasContent,
    hasDraft: p.hasDraft,
    publishAt: p.publishAt,
    seoTitle: p.seoTitle ?? '',
    seoDescription: p.seoDescription ?? '',
    noindex: p.noindex,
    updatedAt: p.updatedAt,
    updatedByName: p.updatedByName,
  });

  const builtIns = BUILT_IN_PAGES.map((b): PageRow => {
    const row = byKey.get(b.key);
    return row
      ? fromApi(row, b)
      : {
          rowKey: builtInRowKey(b.key), id: null, builtIn: b, name: b.name, path: b.path, site: b.site, state: 'live',
          redesigned: false, hasDraft: false, publishAt: null, seoTitle: '', seoDescription: '', noindex: false, updatedAt: null, updatedByName: null,
        };
  });
  // A row whose built-in key the website no longer has is left out: there is no page for it to control.
  const custom = pages.filter((p) => !p.builtInKey).map((p) => fromApi(p, null));
  return [...builtIns, ...custom].sort((a, b) => (a.site === b.site ? a.path.localeCompare(b.path) : a.site === 'us' ? -1 : 1));
}

export type PageTab = 'all' | 'live' | 'scheduled' | 'draft' | 'off' | 'trash';

/** `all` is everything that is not in the trash. */
export const inTab = (row: PageRow, tab: PageTab) => (tab === 'all' ? row.state !== 'trash' : row.state === tab);

export const tabCounts = (rows: PageRow[]): Record<PageTab, number> => ({
  all: rows.filter((r) => inTab(r, 'all')).length,
  live: rows.filter((r) => r.state === 'live').length,
  scheduled: rows.filter((r) => r.state === 'scheduled').length,
  draft: rows.filter((r) => r.state === 'draft').length,
  off: rows.filter((r) => r.state === 'off').length,
  trash: rows.filter((r) => r.state === 'trash').length,
});

/** Every address in use, for checking a new page's address before asking the API. */
export const takenPaths = (rows: PageRow[]): string[] => rows.map((r) => r.path);

/** A free address for a copy of the page at `slug`: slug-copy, slug-copy-2, … */
export function copySlug(slug: string, isTaken: (slug: string) => boolean): string {
  const base = `${slug.split('/').slice(-1)[0] || 'page'}-copy`;
  for (let n = 1; ; n++) {
    const candidate = n === 1 ? base : `${base}-${n}`;
    if (!isTaken(candidate)) return candidate;
  }
}
