import type { Metadata } from 'next';
import { getCmsPage } from '@/lib/cms';
import { absoluteUrl, type SiteRoute } from '@/lib/routes';
import { pageTitle } from '@/lib/company';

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
