import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import BlockRenderer from '@/components/BlockRenderer';
import { getCmsPage } from '@/lib/cms';
import { absoluteUrl, type SiteRoute } from '@/lib/routes';
import { pageTitle } from '@/lib/company';

// A page whose metadata and content the CMS can override. The page file states
// its route, its default title/description and its built-in content; these two
// helpers do the CMS lookup (by the route's cmsSlug) and the hand-off.

/**
 * Metadata for a route: the CMS page's SEO fields where set, else `defaults`.
 *
 * The canonical is self-referencing, so /us/privacy, /us/privacy/ and
 * /us/privacy?utm=... all consolidate onto the clean URL. Only `alternates` is
 * set: Next replaces (not deep-merges) a page's `openGraph`, so emitting one
 * would drop the layout's.
 */
export async function pageMetadata(route: SiteRoute, defaults: { title: string; description?: string }): Promise<Metadata> {
  const page = route.cmsSlug ? await getCmsPage(route.cmsSlug) : null;
  return {
    title: pageTitle(page?.seoTitle ?? page?.title ?? defaults.title),
    description: page?.seoDescription ?? page?.description ?? defaults.description,
    ...(route.canonical === false ? {} : { alternates: { canonical: absoluteUrl(route.path) } }),
  };
}

/** Renders the route's CMS blocks when it has any, else `children` (the built-in page). */
export default async function CmsPage({ route, children }: { route: SiteRoute; children: ReactNode }) {
  const page = route.cmsSlug ? await getCmsPage(route.cmsSlug) : null;
  const hasBlocks = Array.isArray(page?.blocks) && page.blocks.length > 0;
  return hasBlocks ? <BlockRenderer blocks={page.blocks} /> : <>{children}</>;
}
