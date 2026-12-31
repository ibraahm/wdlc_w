import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AgentLocation } from './agents';
import type { PublicPage } from '@wdlc/shared/pages/api';

const cms = vi.hoisted(() => ({ settings: {} as Record<string, unknown> }));
vi.mock('./cms', () => ({
  getCmsNewsPosts: async () => [{ id: 'n1', slug: 'new-branch', title: 'New branch', category: 'NEWS', createdAt: '2026-01-05T10:00:00Z' }],
  getCmsPublicSettings: async () => cms.settings,
  getCmsSetting: async (key: string, fallback: unknown) => cms.settings[key] ?? fallback,
}));

const pages = vi.hoisted(() => ({ index: [] as PublicPage[] }));
vi.mock('./pages', () => ({ getPageIndex: async () => pages.index }));

const locations: AgentLocation[] = [
  { id: 'loc-000001', businessName: 'Horn Market', addressLine: '1 Main St', city: 'Columbus', state: 'OH', zip: '43004', country: 'USA', publicPhone: null, latitude: 39.9, longitude: -82.9 },
  { id: 'loc-000002', businessName: null, addressLine: null, city: 'Seattle', state: 'WA', zip: null, country: null, publicPhone: '206-555-0100', latitude: 47.6, longitude: -122.3 },
];
vi.mock('./agents', async (original) => ({
  ...(await original<typeof import('./agents')>()),
  getAgentLocations: async () => locations,
}));

import sitemap from '../app/sitemap';
import { company } from './company';
import { corridorJsonLd, getCorridors } from './corridors';
import { locationJsonLd, networkJsonLd } from './locations-seo';
import { brandedOnce, pageMetadata, seoMetadata, TITLE_TEMPLATE } from './page-metadata';
import { absoluteUrl, routes, SITE_URL, sitemapRoutes, type SiteRoute } from './routes';
import { breadcrumbJsonLd, organizationJsonLd, organizationRef, usCountryCode, websiteJsonLd } from './seo-schema';
import { SEND_MONEY_KEYS } from '@wdlc/shared/public-site/settings';

const table: Record<string, SiteRoute> = routes;
const openGraphUrl = (m: { openGraph?: unknown }) => (m.openGraph as { url?: string } | undefined)?.url;

beforeEach(() => {
  cms.settings = {};
  pages.index = [];
});

const pageRow = (row: Partial<PublicPage> & { path: string }): PublicPage => ({
  builtInKey: null, title: 'A page', live: true, hasContent: true, seoTitle: null, seoDescription: null, noindex: false,
  updatedAt: '2026-03-01T10:00:00Z', ...row,
});

describe('page metadata', () => {
  it.each(Object.entries(table))('%s has a self-referencing canonical, repeated as og:url', (_key, route) => {
    const meta = pageMetadata(route, { title: 'A page' });
    expect(meta.alternates?.canonical).toBe(absoluteUrl(route.path));
    expect(openGraphUrl(meta)).toBe(absoluteUrl(route.path));
  });

  it('keeps the site name and share image on every Open Graph block', () => {
    const og = seoMetadata({ path: '/us/x', title: 'X', openGraph: { type: 'article' } }).openGraph as Record<string, unknown>;
    expect(og).toMatchObject({ type: 'article', siteName: company.legalName, url: `${SITE_URL}/us/x` });
    expect(og.images).toHaveLength(1);
  });

  it('leaves the brand suffix to the title template', () => {
    expect(TITLE_TEMPLATE).toBe(`%s | ${company.shortName}`);
    expect(pageMetadata(routes.about, { title: 'About Us' }).title).toBe('About Us');
  });

  it('does not repeat the brand in a news headline that already names it', () => {
    expect(brandedOnce('Holiday hours')).toBe('Holiday hours');
    expect(brandedOnce(`${company.shortName} opens in Ohio`)).toEqual({ absolute: `${company.shortName} opens in Ohio` });
  });
});

describe('sitemap', () => {
  it('lists each URL once, as a clean absolute URL', async () => {
    const urls = (await sitemap()).map((e) => e.url);
    expect(urls.filter((u, i) => urls.indexOf(u) !== i)).toEqual([]);
    for (const url of urls) expect(url).toMatch(new RegExp(`^${SITE_URL}/[a-z0-9/-]*[a-z0-9]$`));
  });

  it('lists every static page under exactly its canonical URL', async () => {
    const urls = (await sitemap()).map((e) => e.url);
    for (const route of sitemapRoutes) {
      const canonical = pageMetadata(route, { title: 'A page' }).alternates?.canonical;
      expect(urls, route.path).toContain(canonical);
    }
  });

  it('lists the corridor, state, location and news pages', async () => {
    const urls = (await sitemap()).map((e) => e.url);
    const corridors = getCorridors();
    expect(corridors.length).toBeGreaterThan(10);
    for (const c of corridors) expect(urls).toContain(`${SITE_URL}/us/send-money/${c.slug}`);
    expect(urls).toContain(`${SITE_URL}/us/send-money/east-africa`);
    expect(urls).toContain(`${SITE_URL}/us/find-an-agent/state/ohio`);
    expect(urls).toContain(`${SITE_URL}/us/find-an-agent/horn-market-columbus-oh-000001`);
    expect(urls).toContain(`${SITE_URL}/company/news/new-branch`);
  });

  it('leaves out pages that answer 404: corridors while Send Money is off, pages switched off in admin', async () => {
    cms.settings = { [SEND_MONEY_KEYS.enabled]: false };
    pages.index = [pageRow({ path: routes.trust.path, builtInKey: 'trust', live: false, hasContent: false })];
    const urls = (await sitemap()).map((e) => e.url);
    expect(urls.filter((u) => u.startsWith(`${SITE_URL}/us/send-money/`))).toEqual([]);
    expect(urls).toContain(absoluteUrl(routes.sendMoney.path));
    expect(urls).not.toContain(absoluteUrl(routes.trust.path));
  });

  it('lists the pages made in the console that are live and indexable, and only those', async () => {
    pages.index = [
      pageRow({ path: '/us/holiday-hours' }),
      pageRow({ path: '/us/coming-soon', live: false }),
      pageRow({ path: '/company/internal-note', noindex: true }),
      pageRow({ path: routes.help.path, builtInKey: 'help', noindex: true }),
    ];
    const entries = await sitemap();
    const urls = entries.map((e) => e.url);
    expect(urls).toContain(`${SITE_URL}/us/holiday-hours`);
    expect(entries.find((e) => e.url === `${SITE_URL}/us/holiday-hours`)?.lastModified).toEqual(new Date('2026-03-01T10:00:00Z'));
    expect(urls).not.toContain(`${SITE_URL}/us/coming-soon`);
    expect(urls).not.toContain(`${SITE_URL}/company/internal-note`);
    expect(urls).not.toContain(absoluteUrl(routes.help.path));
  });

  it('never lists the bare domain, which redirects', async () => {
    const urls = (await sitemap()).map((e) => e.url);
    expect(urls).not.toContain(SITE_URL);
    expect(urls).not.toContain(`${SITE_URL}/`);
  });
});

describe('Organization structured data', () => {
  const org = organizationJsonLd(['https://www.facebook.com/example']);

  it('is defined once, from the company facts', () => {
    expect(org['@id']).toBe(`${SITE_URL}/#organization`);
    expect(org).toMatchObject({ name: company.legalName, foundingDate: company.founded, email: company.email, telephone: '+18009397185' });
    expect(org.address).toMatchObject({ streetAddress: company.address.line1, postalCode: company.address.zip, addressCountry: 'US' });
    expect(org.identifier.value).toBe(company.nmls);
    expect(org.sameAs).toContain('https://www.facebook.com/example');
  });

  it('is only referenced by the other nodes', async () => {
    const [corridor] = getCorridors();
    const location = locationJsonLd(locations[0], `${SITE_URL}/us/find-an-agent/x`);
    const network = networkJsonLd(locations, `${SITE_URL}/us/find-an-agent`);
    expect(corridorJsonLd(corridor).provider).toEqual(organizationRef);
    expect(location.parentOrganization).toEqual(organizationRef);
    expect(websiteJsonLd().publisher).toEqual(organizationRef);
    for (const el of network.itemListElement) expect(el.item.parentOrganization).toEqual(organizationRef);
    for (const node of [corridorJsonLd(corridor), location, network, websiteJsonLd()]) {
      const json = JSON.stringify(node);
      expect(json).not.toContain(company.address.line1);
      expect(json).not.toContain('foundingDate');
    }
  });

  it('has no second definition anywhere in the source', () => {
    const src = join(__dirname, '..');
    const files = (readdirSync(src, { recursive: true }) as string[])
      .filter((f) => /\.tsx?$/.test(f) && !f.endsWith('.test.ts'));
    const mentioning = (needle: string) => files.filter((f) => readFileSync(join(src, f), 'utf8').includes(needle));
    expect(mentioning('#organization')).toEqual([join('lib', 'seo-schema.ts')]);
    expect(mentioning('foundingDate')).toEqual([join('lib', 'seo-schema.ts')]);
    expect(mentioning('1999')).toEqual([join('lib', 'company.ts')]);
  });

  it('writes every address country as an ISO code', () => {
    expect(['USA', 'usa', 'US', 'United States', '', null, undefined].map(usCountryCode)).toEqual(Array(7).fill('US'));
    expect(usCountryCode('CA')).toBe('CA');
    const network = networkJsonLd(locations, `${SITE_URL}/us/find-an-agent`);
    expect(network.itemListElement.map((el) => el.item.address.addressCountry)).toEqual(['US', 'US']);
    expect(locationJsonLd(locations[0], 'https://x').address.addressCountry).toBe('US');
  });
});

describe('breadcrumbs', () => {
  it('link every crumb with an absolute URL', () => {
    const list = breadcrumbJsonLd([{ name: 'Home', path: routes.home.path }, { name: 'Send Money', path: routes.sendMoney.path }]);
    expect(list.itemListElement.map((i) => i.item)).toEqual([`${SITE_URL}/us`, `${SITE_URL}/us/send-money`]);
    expect(list.itemListElement.map((i) => i.position)).toEqual([1, 2]);
  });
});
