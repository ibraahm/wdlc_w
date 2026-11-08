import { getFeatures, hiddenHrefs } from '@/lib/site-features';
import type { MetadataRoute } from 'next';
import { getAgentLocations, locationSlug } from '@/lib/agents';
import { getCorridors } from '@/lib/corridors';
import { getCmsNewsPosts } from '@/lib/cms';
import { getSendMoneyConfig } from '@/lib/send-money-config';
import { REGION_PAGES, regionCorridors, type RegionPageSlug } from '@/lib/regions';
import { usState } from '@/lib/us-states';
import { policyDates } from '@/lib/site';

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://worlddirectlink.com';

// Static public routes across the customer site (/us) and the corporate site
// (/company). CMS forms are intentionally omitted (transactional, not content).
const ROUTES = [
  '/us',
  '/company',
  '/company/about',
  '/us/services',
  '/us/services/track',
  '/us/send-money',
  '/us/find-an-agent',
  '/us/agents/become-an-agent',
  '/us/agents/resources',
  '/us/agents/partners',
  '/company/compliance',
  '/us/compliance/fraud',
  '/us/compliance/report',
  '/company/compliance/law-enforcement',
  '/company/compliance/resources',
  '/company/news',
  '/company/licenses',
  '/us/trust',
  '/us/support/help',
  '/us/support/contact',
  '/us/privacy',
  '/us/terms',
  '/us/accessibility',
  '/us/legal/cookies',
  '/us/legal/electronic-communications',
];

// lastModified is only set where a real date exists (a policy's effective date,
// a corridor's last edit, an article's publish date). Stamping every URL with
// "now" on each request teaches search engines to ignore the field.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [hidden, locations, corridors, posts, { enabled }] = await Promise.all([
    getFeatures().then(hiddenHrefs),
    getAgentLocations(),
    getCorridors(),
    getCmsNewsPosts(),
    getSendMoneyConfig(),
  ]);

  const staticEntries: MetadataRoute.Sitemap = ROUTES.filter((path) => !hidden.has(path)).map((path) => ({
    url: `${SITE}${path}`,
    ...(policyDates[path] ? { lastModified: policyDates[path] } : {}),
    changeFrequency: path === '/us' ? ('weekly' as const) : ('monthly' as const),
    priority: path === '/us' ? 1 : path === '/company' ? 0.9 : 0.7,
  }));

  // Regional landing pages (East Africa, Africa) - only while corridor pages are live.
  const regionEntries: MetadataRoute.Sitemap = enabled
    ? (Object.keys(REGION_PAGES) as RegionPageSlug[])
        .filter((slug) => regionCorridors(slug, corridors).length > 0)
        .map((slug) => ({ url: `${SITE}/us/send-money/${slug}`, changeFrequency: 'weekly' as const, priority: 0.9 }))
    : [];

  // Corridor pages (USA → country) - the programmatic money-transfer SEO set.
  const corridorEntries: MetadataRoute.Sitemap = corridors.map((c) => ({
    url: `${SITE}/us/send-money/${c.slug}`,
    ...(c.updatedAt ? { lastModified: new Date(c.updatedAt) } : {}),
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }));

  // Per-state agent pages.
  const stateSlugs = new Set(locations.map((l) => usState(l.state)?.slug).filter(Boolean) as string[]);
  const stateEntries: MetadataRoute.Sitemap = Array.from(stateSlugs).map((slug) => ({
    url: `${SITE}/us/find-an-agent/state/${slug}`,
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }));

  // Per-location pages for the agent network (drives local map/search SEO).
  const locationEntries: MetadataRoute.Sitemap = locations.map((loc) => ({
    url: `${SITE}/us/find-an-agent/${locationSlug(loc)}`,
    changeFrequency: 'monthly' as const,
    priority: 0.6,
  }));

  // News and press posts, dated by their real publish time.
  const newsEntries: MetadataRoute.Sitemap = posts.map((p) => ({
    url: `${SITE}/company/news/${p.slug}`,
    lastModified: new Date(p.publishedAt ?? p.createdAt),
    changeFrequency: 'yearly' as const,
    priority: 0.5,
  }));

  return [...staticEntries, ...regionEntries, ...corridorEntries, ...stateEntries, ...locationEntries, ...newsEntries];
}
