import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { documentModules, type PageDocument } from '@wdlc/shared/pages/blocks';
import { builtInPage } from '@wdlc/shared/pages/built-in';
import { defaultDocument } from '@wdlc/shared/pages/defaults';
import { siteOfPath } from '@wdlc/shared/pages/paths';
import { fillTokens } from '@wdlc/shared/pages/tokens';
import Blocks from '@/components/blocks/Blocks';
import { brandedOnce, seoMetadata } from '@/lib/page-metadata';
import { pageTokenValues } from '@/lib/page-tokens';
import { getBuiltInRow, getPageBlocks, getPageRow } from '@/lib/pages';
import { routes, type SiteRoute } from '@/lib/routes';
import { SHARED_MODULES, moduleNodes, type ModuleComponents } from '@/page-modules/shared';

// Every page of the site goes through here, so the admin console has the same
// control over all of them: switch a page off, retitle it for search engines,
// redesign it. A page built into the site (pageKey names it in lib/routes.ts)
// shows its default document from packages/shared/src/pages/defaults until
// someone publishes a change; a page made in the console has only its blocks.

const routeOf = (pageKey: string): SiteRoute | undefined => (routes as Record<string, SiteRoute>)[pageKey];

const NOINDEX: Metadata = { robots: { index: false, follow: true } };

/** Metadata for a built-in page: its own title and description unless the console has set others. */
export async function managedMetadata(pageKey: string): Promise<Metadata> {
  const page = builtInPage(pageKey);
  if (!page) throw new Error(`No built-in page is registered as "${pageKey}"`);
  const row = await getBuiltInRow(pageKey);
  const values = pageTokenValues(routeOf(pageKey)?.effectiveDate);
  const description = fillTokens(row?.seoDescription || page.description, values);
  const title = row?.seoTitle
    ? brandedOnce(fillTokens(row.seoTitle, values))
    : page.titleAbsolute ? { absolute: fillTokens(page.title, values) } : fillTokens(page.title, values);
  return { ...seoMetadata({ path: page.path, title, description }), ...(row?.noindex ? NOINDEX : {}) };
}

export default async function ManagedPage({ pageKey, parts, modules, before }: {
  pageKey: string;
  /** The page's own coded parts, by module key. */
  parts?: ModuleComponents;
  /** Ready-made elements for modules that need this request's data (the agent finder's search). */
  modules?: Record<string, ReactNode>;
  /** What belongs to the page whatever its design: its structured data. */
  before?: ReactNode;
}) {
  const row = await getBuiltInRow(pageKey);
  if (row && !row.live) notFound();
  const blocks: PageDocument = (row?.hasContent ? await getPageBlocks(row.path) : null) ?? defaultDocument(pageKey);
  return (
    <>
      {before}
      <Blocks
        blocks={blocks}
        values={pageTokenValues(routeOf(pageKey)?.effectiveDate)}
        modules={{ ...moduleNodes({ ...SHARED_MODULES, ...parts }, documentModules(blocks), pageKey), ...modules }}
      />
    </>
  );
}

// ── Pages made in the console ────────────────────────────────────────────────

/** The public address the console-page route was asked for, or null when it is not one such a page can have. */
export function customPath(site: string, slug: string[]): string | null {
  const path = `/${site}/${slug.join('/')}`;
  return siteOfPath(path) === site && slug.every((s) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s)) ? path : null;
}

async function liveCustomRow(path: string | null) {
  const row = path ? await getPageRow(path) : undefined;
  return row && !row.builtInKey && row.live ? row : null;
}

export async function customPageMetadata(path: string | null): Promise<Metadata> {
  const row = await liveCustomRow(path);
  if (!row) return { title: 'Page not found' };
  const values = pageTokenValues();
  return {
    ...seoMetadata({
      path: row.path,
      title: brandedOnce(fillTokens(row.seoTitle || row.title, values)),
      description: row.seoDescription ? fillTokens(row.seoDescription, values) : undefined,
    }),
    ...(row.noindex ? NOINDEX : {}),
  };
}

export async function CustomPage({ path }: { path: string | null }) {
  const row = await liveCustomRow(path);
  const blocks = row && (await getPageBlocks(row.path));
  if (!blocks) notFound();
  return <Blocks blocks={blocks} values={pageTokenValues()} modules={moduleNodes(SHARED_MODULES, documentModules(blocks), null)} />;
}
