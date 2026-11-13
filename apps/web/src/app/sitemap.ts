import type { MetadataRoute } from 'next';
import { getFeatures } from '@/lib/site-features';
import { getAgentLocations, locationSlug } from '@/lib/agents';
import { getCorridors } from '@/lib/corridors';
import { getCmsNewsPosts } from '@/lib/cms';
import { getSendMoneyConfig } from '@/lib/send-money-config';
import { REGION_PAGES, regionCorridors, type RegionPageSlug } from '@/lib/regions';
import { usState } from '@/lib/us-states';
import {
  absoluteUrl, agentLocationPath, agentStatePath, corridorPath, hiddenPaths, newsPostPath, regionPath, sitemapRoutes,
} from '@/lib/routes';

// lastModified is only set where a real date exists (a policy's effective date,
// a corridor's last edit, an article's publish date). Stamping every URL with
// "now" on each request teaches search engines to ignore the field.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [hidden, locations, corridors, posts, { enabled }] = await Promise.all([
    getFeatures().then(hiddenPaths),
    getAgentLocations(),
    getCorridors(),
    getCmsNewsPosts(),
    getSendMoneyConfig(),
  ]);

  const staticEntries: MetadataRoute.Sitemap = sitemapRoutes.filter((r) => !hidden.has(r.path)).map((r) => ({
    url: absoluteUrl(r.path),
    ...(r.effectiveDate ? { lastModified: r.effectiveDate } : {}),
    changeFrequency: r.sitemap!.changeFrequency,
    priority: r.sitemap!.priority,
  }));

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
        ...(c.updatedAt ? { lastModified: new Date(c.updatedAt) } : {}),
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

  return [...staticEntries, ...regionEntries, ...corridorEntries, ...stateEntries, ...locationEntries, ...newsEntries];
}
