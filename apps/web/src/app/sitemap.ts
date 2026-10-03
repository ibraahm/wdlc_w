import type { MetadataRoute } from 'next';
import { getAgentLocations, locationSlug } from '@/lib/agents';
import { getCorridors } from '@/lib/corridors';

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://worlddirectlink.com';

// Static public routes. News posts and CMS forms are intentionally omitted -
// add dynamic entries here if/when those need indexing.
const ROUTES = [
  '/',
  '/about',
  '/about/company',
  '/services',
  '/services/send-money',
  '/services/cash-pickup',
  '/services/bank-deposit',
  '/services/mobile-wallet',
  '/services/track',
  '/send-money',
  '/find-an-agent',
  '/agents/become-an-agent',
  '/agents/resources',
  '/agents/partners',
  '/compliance',
  '/compliance/fraud',
  '/compliance/report',
  '/compliance/notices',
  '/compliance/law-enforcement',
  '/compliance/resources',
  '/news',
  '/news/press',
  '/licenses',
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
  const staticEntries = ROUTES.map((path) => ({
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

  return [...staticEntries, ...locationEntries, ...corridorEntries];
}
