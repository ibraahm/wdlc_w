import { getFeatures, hiddenHrefs } from '@/lib/site-features';
import type { MetadataRoute } from 'next';
import { getAgentLocations, locationSlug } from '@/lib/agents';
import { getCorridors } from '@/lib/corridors';
import { getCmsNewsPosts } from '@/lib/cms';
import { getSendMoneyConfig } from '@/lib/send-money-config';
import { REGION_PAGES, regionCorridors, type RegionPageSlug } from '@/lib/regions';
import { usState } from '@/lib/us-states';

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://worlddirectlink.com';

// Static public routes. CMS forms are intentionally omitted.
const ROUTES = [
  '/',
  '/about',
  '/services',
  '/services/track',
  '/send-money',
  '/find-an-agent',
  '/agents/become-an-agent',
  '/agents/resources',
  '/agents/partners',
  '/compliance',
  '/compliance/fraud',
  '/compliance/report',
  '/compliance/law-enforcement',
  '/compliance/resources',
  '/news',
  '/licenses',
  '/trust',
  '/press-kit',
  '/support/help',
  '/support/contact',
  '/privacy',
  '/terms',
  '/accessibility',
  '/legal/cookies',
  '/legal/electronic-communications',
];

// lastModified is only set where a real edit date exists; stamping every URL
// with "now" on each request teaches search engines to ignore the field.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const hidden = hiddenHrefs(await getFeatures());
  const staticEntries = ROUTES.filter((path) => !hidden.has(path)).map((path) => ({
    url: `${SITE}${path}`,
    changeFrequency: (path === '/' ? 'weekly' : 'monthly') as 'weekly' | 'monthly',
    priority: path === '/' ? 1 : 0.7,
  }));

  // Per-location pages for the agent network (drives local map/search SEO).
  const locations = await getAgentLocations();
  const locationEntries = locations.map((loc) => ({
    url: `${SITE}/find-an-agent/${locationSlug(loc)}`,
    changeFrequency: 'monthly' as const,
    priority: 0.6,
  }));

  // Corridor pages (USA → country) - the programmatic money-transfer SEO set.
  const corridors = await getCorridors();
  const corridorEntries = corridors.map((c) => ({
    url: `${SITE}/send-money/${c.slug}`,
    ...(c.updatedAt ? { lastModified: new Date(c.updatedAt) } : {}),
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }));

  // Regional landing pages (East Africa, Africa) - only while corridor pages are live.
  const { enabled } = await getSendMoneyConfig();
  const regionEntries = enabled
    ? (Object.keys(REGION_PAGES) as RegionPageSlug[])
        .filter((slug) => regionCorridors(slug, corridors).length > 0)
        .map((slug) => ({ url: `${SITE}/send-money/${slug}`, changeFrequency: 'weekly' as const, priority: 0.9 }))
    : [];

  // Per-state agent pages.
  const stateSlugs = new Set(locations.map((l) => usState(l.state)?.slug).filter(Boolean) as string[]);
  const stateEntries = Array.from(stateSlugs).map((slug) => ({
    url: `${SITE}/find-an-agent/state/${slug}`,
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }));

  // News and press posts.
  const posts = await getCmsNewsPosts();
  const newsEntries = posts.map((p) => ({
    url: `${SITE}/news/${p.slug}`,
    lastModified: new Date(p.publishedAt ?? p.createdAt),
    changeFrequency: 'yearly' as const,
    priority: 0.5,
  }));

  return [...staticEntries, ...regionEntries, ...corridorEntries, ...stateEntries, ...locationEntries, ...newsEntries];
}
