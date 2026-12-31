import type { MetadataRoute } from 'next';
import { getPageIndex } from '@/lib/pages';
import { getAgentLocations, locationSlug } from '@/lib/agents';
import { getCorridors } from '@/lib/corridors';
import { getCmsNewsPosts } from '@/lib/cms';
import { getSendMoneyConfig } from '@/lib/send-money-config';
import { REGION_PAGES, regionCorridors, type RegionPageSlug } from '@/lib/regions';
import { usState } from '@/lib/us-states';
import {
  absoluteUrl, agentLocationPath, agentStatePath, corridorPath, newsPostPath, regionPath, sitemapRoutes,
} from '@/lib/routes';

// lastModified is only set where a real date exists (a policy's effective date,
// an article's publish date). Stamping every URL with
// "now" on each request teaches search engines to ignore the field.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const corridors = getCorridors();
  const [pages, locations, posts, { enabled }] = await Promise.all([
    getPageIndex(),
    getAgentLocations(),
    getCmsNewsPosts(),
    getSendMoneyConfig(),
  ]);

  // Pages the admin console has switched off, or asked search engines to skip, are left out.
  const unlisted = new Set(pages.filter((p) => !p.live || p.noindex).map((p) => p.path));
  const staticEntries: MetadataRoute.Sitemap = sitemapRoutes.filter((r) => !unlisted.has(r.path)).map((r) => ({
    url: absoluteUrl(r.path),
    ...(r.effectiveDate ? { lastModified: r.effectiveDate } : {}),
    changeFrequency: r.sitemap!.changeFrequency,
    priority: r.sitemap!.priority,
  }));

  // Pages made in the console's page builder, dated by their last change.
  const customEntries: MetadataRoute.Sitemap = pages
    .filter((p) => !p.builtInKey && p.live && !p.noindex)
    .map((p) => ({ url: absoluteUrl(p.path), lastModified: new Date(p.updatedAt), changeFrequency: 'monthly' as const, priority: 0.6 }));

  // Regional landing pages (East Africa, Africa) - only while corridor pages are live.
  const regionEntries: MetadataRoute.Sitemap = enabled
    ? (Object.keys(REGION_PAGES) as RegionPageSlug[])
        .filter((slug) => regionCorridors(slug, corridors).length > 0)
        .map((slug) => ({ url: absoluteUrl(regionPath(slug)), changeFrequency: 'weekly' as const, priority: 0.9 }))
    : [];

  // Corridor pages (USA → country) - the programmatic money-transfer SEO set.
  // Like the regional pages, they answer 404 while Send Money is switched off.
  const corridorEntries: MetadataRoute.Sitemap = enabled
    ? corridors.map((c) => ({
        url: absoluteUrl(corridorPath(c.slug)),
        changeFrequency: 'weekly' as const,
        priority: 0.8,
      }))
    : [];

  const stateSlugs = new Set(locations.map((l) => usState(l.state)?.slug).filter(Boolean) as string[]);
  const stateEntries: MetadataRoute.Sitemap = Array.from(stateSlugs).map((slug) => ({
    url: absoluteUrl(agentStatePath(slug)),
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }));

  // Per-location pages for the agent network (drives local map/search SEO).
  const locationEntries: MetadataRoute.Sitemap = locations.map((loc) => ({
    url: absoluteUrl(agentLocationPath(locationSlug(loc))),
    changeFrequency: 'monthly' as const,
    priority: 0.6,
  }));

  // News and press posts, dated by their real publish time.
  const newsEntries: MetadataRoute.Sitemap = posts.map((p) => ({
    url: absoluteUrl(newsPostPath(p.slug)),
    lastModified: new Date(p.publishedAt ?? p.createdAt),
    changeFrequency: 'yearly' as const,
    priority: 0.5,
  }));

  return [...staticEntries, ...customEntries, ...regionEntries, ...corridorEntries, ...stateEntries, ...locationEntries, ...newsEntries];
}
