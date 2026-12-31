// What the admin console says about the site's pages: which are switched off,
// their search titles, and the blocks of the ones it has redesigned or made.
// One cached read of the index per render; an admin save refreshes it at once
// through /api/revalidate (tag CACHE_TAGS.pages).
//
// If the API cannot be reached the index reads as empty, so every built-in
// page shows as it is written in code and console-made pages are not found.

import { CACHE_TAGS } from '@wdlc/shared/public-site/revalidation';
import { PAGES_API, type PagePreview, type PublicPage, type PublicPageContent } from '@wdlc/shared/pages/api';
import { readDocument, type PageDocument } from '@wdlc/shared/pages/blocks';
import { cache } from 'react';
import { backendUrl, fetchJson, logBackendFailure } from './backend';

const TAGS = [CACHE_TAGS.pages];

export const getPageIndex = cache(async (): Promise<PublicPage[]> => {
  const rows = await fetchJson<PublicPage[]>(PAGES_API.index, { fallback: [], revalidate: 60, tags: TAGS });
  return Array.isArray(rows) ? rows : [];
});

/** The console's row for a built-in page, if it has ever changed that page. */
export async function getBuiltInRow(key: string): Promise<PublicPage | undefined> {
  return (await getPageIndex()).find((p) => p.builtInKey === key);
}

/** The console's row for the page at `path`. */
export async function getPageRow(path: string): Promise<PublicPage | undefined> {
  return (await getPageIndex()).find((p) => p.path === path);
}

/** Paths of pages that exist but are not open to visitors; menus and the sitemap leave them out. */
export async function getHiddenPaths(): Promise<Set<string>> {
  return new Set((await getPageIndex()).filter((p) => !p.live).map((p) => p.path));
}

/** The live blocks of a page, or null when it has none of its own. */
export const getPageBlocks = cache(async (path: string): Promise<PageDocument | null> => {
  const content = await fetchJson<PublicPageContent | null>(PAGES_API.content(path), { fallback: null, revalidate: 60, tags: TAGS, missingOk: true });
  return content ? readDocument(content.blocks) : null;
});

/** A page as its editor left it. Never cached: the token expires and the draft changes. */
export async function getPagePreview(token: string): Promise<PagePreview | null> {
  const path = PAGES_API.preview(token);
  try {
    const res = await fetch(backendUrl(path), { cache: 'no-store' });
    if (res.ok) return (await res.json()) as PagePreview;
    if (res.status !== 404) logBackendFailure('/cms/pages/preview', `HTTP ${res.status}`);
  } catch (err) {
    logBackendFailure('/cms/pages/preview', err);
  }
  return null;
}
