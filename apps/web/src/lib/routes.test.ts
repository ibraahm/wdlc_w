import { describe, expect, it } from 'vitest';
import { REGION_PAGES } from './regions';
import {
  hiddenPaths, routes, sitemapRoutes, type SiteRoute,
} from './routes';
import {
  companyFooterNav, companyHeaderNav, companyUtilityNav, footerNav, headerNav, utilityNav, type NavNode,
} from './site';
import { FEATURE_DEFAULTS } from '@wdlc/shared/public-site/settings';

const table: Record<string, SiteRoute> = routes;
const all = Object.values(table);
const paths = all.map((r) => r.path);

describe('route table', () => {
  it('gives every route its own path', () => {
    expect(paths.filter((p, i) => paths.indexOf(p) !== i)).toEqual([]);
  });

  it('writes paths absolute, without a trailing slash, query or hash', () => {
    for (const path of paths) expect(path).toMatch(/^\/[a-z0-9/-]*[a-z0-9]$/);
  });

  it('gives each CMS form one page', () => {
    const slugs = all.flatMap((r) => (r.formSlug ? [r.formSlug] : []));
    expect(slugs.filter((s, i) => slugs.indexOf(s) !== i)).toEqual([]);
  });
});

describe('default menus', () => {
  const links = [
    ...utilityNav,
    ...companyUtilityNav,
    ...[...headerNav, ...companyHeaderNav].flatMap((n: NavNode) => [n, ...(n.children ?? [])]),
    ...[...footerNav, ...companyFooterNav].flatMap((c) => c.links),
  ];
  const sendMoney = routes.sendMoney.path;
  const isDynamicSendMoneyPage = (path: string) => {
    if (!path.startsWith(`${sendMoney}/`)) return false;
    const slug = path.slice(sendMoney.length + 1);
    return slug in REGION_PAGES || /^usa-to-[a-z0-9-]+$/.test(slug);
  };

  it('has links to check', () => {
    expect(links.length).toBeGreaterThan(20);
  });

  it.each(links.map((l) => [l.label, l.href]))('%s -> %s is a page in the table', (_label, href) => {
    if (/^(https?:|mailto:|tel:)/.test(href)) return;
    const path = href.split(/[?#]/)[0];
    expect(paths.includes(path) || isDynamicSendMoneyPage(path)).toBe(true);
  });
});

describe('sitemap', () => {
  it('lists exactly the routes that declare a sitemap entry, in table order', () => {
    expect(sitemapRoutes.map((r) => r.path)).toEqual(all.filter((r) => r.sitemap).map((r) => r.path));
  });

  it('lists every page in the table', () => {
    expect(sitemapRoutes).toHaveLength(all.length);
  });
});

describe('hiddenPaths', () => {
  it('hides a page exactly while its switch is off', () => {
    expect(hiddenPaths({ ...FEATURE_DEFAULTS })).toEqual(new Set());
    expect(hiddenPaths({ ...FEATURE_DEFAULTS, 'feature.trustPage': false })).toEqual(new Set([routes.trust.path]));
  });
});
