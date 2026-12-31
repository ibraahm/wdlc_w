import { describe, expect, it } from 'vitest';
import { REGION_PAGES } from './regions';
import { couldBeCustomPage } from './custom-pages';
import { routes, sitemapRoutes, type SiteRoute, isOpenDuringMaintenance } from './routes';
import {
  companyFooterNav, companyHeaderNav, companyUtilityNav, footerNav, headerNav, utilityNav, type NavNode,
} from './site';
import { BUILT_IN_PAGES } from '@wdlc/shared/pages/built-in';
import { isReservedPath, PAGE_PATH_PATTERN, siteOfPath } from '@wdlc/shared/pages/paths';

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

// The console lists the site's own pages from packages/shared/src/pages/
// built-in.ts; this table stays the place their paths are written.
describe('built-in pages, as the admin console lists them', () => {
  it('are exactly the routes in the table, at the same paths', () => {
    expect(Object.fromEntries(BUILT_IN_PAGES.map((p) => [p.key, p.path]))).toEqual(
      Object.fromEntries(Object.entries(table).map(([key, route]) => [key, route.path])),
    );
  });

  it('each belong to the site their path is under, at an address the console accepts', () => {
    for (const page of BUILT_IN_PAGES) {
      expect(siteOfPath(page.path), page.key).toBe(page.site);
      expect(page.path, page.key).toMatch(PAGE_PATH_PATTERN);
      expect(isReservedPath(page.path), page.key).toBe(false);
    }
  });

  it('have a title and a description', () => {
    for (const page of BUILT_IN_PAGES) {
      expect(page.title.length, page.key).toBeGreaterThan(3);
      expect(page.description.length, page.key).toBeGreaterThan(20);
    }
  });
});

describe('maintenance allowlist', () => {
  it('opens exactly the routes marked openDuringMaintenance, plus the legal pages', () => {
    for (const route of all) {
      const underOpenPrefix =
        route.path.startsWith('/us/legal/') ||
        all.some((r) => r.openDuringMaintenance && route.path.startsWith(`${r.path}/`));
      expect(isOpenDuringMaintenance(route.path), route.path).toBe(!!route.openDuringMaintenance || underOpenPrefix);
    }
  });

  it('keeps the application, contact and report forms reachable', () => {
    for (const key of ['becomeAgent', 'contact', 'report'] as const) {
      expect(isOpenDuringMaintenance(routes[key].path), key).toBe(true);
    }
  });

  it('opens pages beneath an open page but not look-alike siblings', () => {
    const open = routes.contact.path;
    expect(isOpenDuringMaintenance(`${open}/thanks`)).toBe(true);
    expect(isOpenDuringMaintenance(`${open}-us`)).toBe(false);
    expect(isOpenDuringMaintenance('/us/legal/anything')).toBe(true);
    expect(isOpenDuringMaintenance('/us/legal')).toBe(false);
  });

  it('closes the home pages and the send-money pages', () => {
    for (const key of ['home', 'company', 'sendMoney', 'findAgent'] as const) {
      expect(isOpenDuringMaintenance(routes[key].path), key).toBe(false);
    }
  });
});

describe('addresses a console-made page can have', () => {
  it('are under a site, and neither a coded page nor a reserved address', () => {
    for (const path of ['/us/holiday-hours', '/company/careers', '/us/agents/training', '/us/a/b/c']) expect(couldBeCustomPage(path), path).toBe(true);
    for (const path of [
      '/', '/us', '/company', routes.privacy.path, routes.becomeAgent.path, '/us/send-money/usa-to-kenya', '/us/find-an-agent/ohio',
      '/company/news/a-post', '/site-page/us/x', '/us/Holiday', '/us/a/b/c/d', '/api/revalidate', '/builder-canvas', '/favicon.ico',
    ]) expect(couldBeCustomPage(path), path).toBe(false);
  });
});
