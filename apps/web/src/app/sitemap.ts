import type { MetadataRoute } from 'next';
import { getAgentLocations, locationSlug } from '@/lib/agents';
import { getCorridors } from '@/lib/corridors';
import { getCmsNewsPosts } from '@/lib/cms';
import { policyDates } from '@/lib/site';

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://worlddirectlink.com';

// Static public routes. CMS forms are intentionally omitted (they are
// transactional, not content). News and press articles are added below.
const ROUTES = [
  '/us',
  '/company',
  '/company/about',
  '/company/about/company',
  '/us/services',
  '/us/services/send-money',
  '/us/services/cash-pickup',
  '/us/services/bank-deposit',
  '/us/services/mobile-wallet',
  '/us/services/track',
  '/us/send-money',
  '/us/find-an-agent',
  '/us/agents/become-an-agent',
  '/us/agents/resources',
  '/us/agents/partners',
  '/company/compliance',
  '/us/compliance/fraud',
  '/us/compliance/report',
  '/company/compliance/notices',
  '/company/compliance/law-enforcement',
  '/company/compliance/resources',
  '/company/news',
  '/company/news/press',
  '/company/licenses',
  '/us/support/help',
  '/us/support/contact',
  '/us/privacy',
  '/us/terms',
  '/us/accessibility',
  '/us/legal/cookies',
  '/us/legal/electronic-communications',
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
    changeFrequency: path === '/us' ? ('weekly' as const) : ('monthly' as const),
    priority: path === '/us' ? 1 : path === '/company' ? 0.9 : 0.7,
  }));

  // Per-location pages for the agent network (drives local map/search SEO).
  const locationEntries: MetadataRoute.Sitemap = locations.map((loc) => ({
    url: `${SITE}/us/find-an-agent/${locationSlug(loc)}`,
    changeFrequency: 'monthly' as const,
    priority: 0.6,
  }));

  // Corridor pages (USA → country) - the programmatic money-transfer SEO set.
  const corridorEntries: MetadataRoute.Sitemap = corridors.map((c) => ({
    url: `${SITE}/us/send-money/${c.slug}`,
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }));

  // News + press articles - the site's regularly fresh content, dated by
  // their actual publish time so crawlers can prioritise new ones.
  const articleEntries: MetadataRoute.Sitemap = posts.map((p) => ({
    url: `${SITE}/company/news/${p.slug}`,
    lastModified: p.publishedAt ?? p.createdAt,
    changeFrequency: 'yearly' as const,
    priority: 0.5,
  }));

  return [...staticEntries, ...locationEntries, ...corridorEntries, ...articleEntries];
}
