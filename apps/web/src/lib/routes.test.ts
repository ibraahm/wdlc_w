import { describe, expect, it } from 'vitest';
import { REGION_PAGES } from './regions';
import {
  hasDedicatedFormPage, hiddenPaths, isOpenDuringMaintenance, routes, sitemapRoutes, type SiteRoute,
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
    for (const slug of slugs) expect(hasDedicatedFormPage(slug), slug).toBe(true);
    expect(hasDedicatedFormPage('some-other-form')).toBe(false);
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

describe('maintenance allowlist', () => {
  it('opens exactly the routes marked openDuringMaintenance, plus forms and legal pages', () => {
    for (const route of all) {
      const underOpenPrefix =
        route.path.startsWith('/us/forms/') || route.path.startsWith('/us/legal/') ||
        all.some((r) => r.openDuringMaintenance && route.path.startsWith(`${r.path}/`));
      expect(isOpenDuringMaintenance(route.path), route.path).toBe(!!route.openDuringMaintenance || underOpenPrefix);
    }
  });

  it('keeps the application, contact and report forms reachable', () => {
    for (const key of ['becomeAgent', 'contact', 'report', 'tellerApplication'] as const) {
      expect(isOpenDuringMaintenance(routes[key].path), key).toBe(true);
    }
  });

  it('opens pages beneath an open page but not look-alike siblings', () => {
    const open = routes.contact.path;
    expect(isOpenDuringMaintenance(`${open}/thanks`)).toBe(true);
    expect(isOpenDuringMaintenance(`${open}-us`)).toBe(false);
    expect(isOpenDuringMaintenance('/us/forms/anything')).toBe(true);
    expect(isOpenDuringMaintenance('/us/forms')).toBe(false);
  });

  it('closes the home pages and the send-money pages', () => {
    for (const key of ['home', 'company', 'sendMoney', 'findAgent'] as const) {
      expect(isOpenDuringMaintenance(routes[key].path), key).toBe(false);
    }
  });
});

describe('sitemap', () => {
  it('lists exactly the routes that declare a sitemap entry, in table order', () => {
    expect(sitemapRoutes.map((r) => r.path)).toEqual(all.filter((r) => r.sitemap).map((r) => r.path));
  });

  it('leaves out the transactional pages', () => {
    const listed = sitemapRoutes.map((r) => r.path);
    expect(listed).not.toContain(routes.tellerApplication.path);
    expect(listed).toContain(routes.home.path);
  });
});

describe('hiddenPaths', () => {
  it('hides a page exactly while its switch is off', () => {
    expect(hiddenPaths({ ...FEATURE_DEFAULTS })).toEqual(new Set());
    expect(hiddenPaths({ ...FEATURE_DEFAULTS, 'feature.trustPage': false })).toEqual(new Set([routes.trust.path]));
  });
});
