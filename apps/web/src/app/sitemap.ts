import type { MetadataRoute } from 'next';
import { getAgentLocations, locationSlug } from '@/lib/agents';
import { getCorridors } from '@/lib/corridors';
import { getCmsNewsPosts } from '@/lib/cms';
import { policyDates } from '@/lib/site';

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://worlddirectlink.com';

// Static public routes. CMS forms are intentionally omitted (they are
// transactional, not content). News and press articles are added below.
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

// lastModified policy: only report a date we actually know. Stamping every URL
// with "now" on each crawl (the previous behaviour) tells search engines the
// whole site changed every time they look, so they learn to ignore the field
// entirely. Policy pages carry their real effective date; articles their
// publish date; everything else omits it, which engines treat as "unknown".
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [locations, corridors, posts] = await Promise.all([
    getAgentLocations(),
    getCorridors(),
    getCmsNewsPosts(),
  ]);

  const staticEntries: MetadataRoute.Sitemap = ROUTES.map((path) => ({
    url: `${SITE}${path}`,
    ...(policyDates[path] ? { lastModified: policyDates[path] } : {}),
    changeFrequency: path === '/' ? ('weekly' as const) : ('monthly' as const),
    priority: path === '/' ? 1 : 0.7,
  }));

  // Per-location pages for the agent network (drives local map/search SEO).
  const locationEntries: MetadataRoute.Sitemap = locations.map((loc) => ({
    url: `${SITE}/find-an-agent/${locationSlug(loc)}`,
    changeFrequency: 'monthly' as const,
    priority: 0.6,
  }));

  // Corridor pages (USA → country) - the programmatic money-transfer SEO set.
  const corridorEntries: MetadataRoute.Sitemap = corridors.map((c) => ({
    url: `${SITE}/send-money/${c.slug}`,
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }));

  // News + press articles - the site's regularly fresh content, dated by
  // their actual publish time so crawlers can prioritise new ones.
  const articleEntries: MetadataRoute.Sitemap = posts.map((p) => ({
    url: `${SITE}/news/${p.slug}`,
    lastModified: p.publishedAt ?? p.createdAt,
    changeFrequency: 'yearly' as const,
    priority: 0.5,
  }));

  return [...staticEntries, ...locationEntries, ...corridorEntries, ...articleEntries];
}
