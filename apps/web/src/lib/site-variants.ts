// The public site is two sites sharing one header and footer: the customer
// site (/us) and the corporate site (/company). Everything that differs
// between them in that chrome is declared here; each section layout passes its
// own to SiteNav and Footer.

import { company } from './company';
import { getCmsFooterNav, getCmsNav, getCmsUtilityNav } from './cms';
import { getCorridors, type Corridor } from './corridors';
import { regionCorridors } from './regions';
import { routes } from './routes';
import { getSendMoneyConfig } from './send-money-config';
import {
  companyFooterNav,
  companyHeaderNav,
  companyUtilityNav,
  footerNav,
  headerNav,
  utilityNav,
  type NavNode,
} from './site';

type NavLink = { label: string; href: string };
type FooterColumn = { title: string; links: NavLink[] };

export type SiteVariant = {
  home: string;
  /** Header brand: name, and the line under it. */
  brand: { name: string; sub: string };
  /** The button at the end of the header. */
  cta: NavLink;
  /** Cross-link to the other of the two sites. */
  otherSite: NavLink;
  menus: () => Promise<{ nav: NavNode[]; utility: NavLink[] }>;
  footerColumns: () => Promise<FooterColumn[]>;
  /** Corridors linked from the footer's "Send money to" strip; none hides the strip. */
  footerCorridors: () => Promise<Corridor[]>;
};

/** Customer site: menus and footer columns come from the CMS once the admin has configured them. */
export const usSite: SiteVariant = {
  home: routes.home.path,
  brand: { name: company.shortName, sub: company.tagline },
  cta: { label: 'Find an Agent', href: routes.findAgent.path },
  otherSite: { label: 'Corporate', href: routes.company.path },
  async menus() {
    const [cmsItems, cmsUtility] = await Promise.all([getCmsNav(), getCmsUtilityNav()]);
    return {
      nav: cmsItems && cmsItems.length > 0
        ? cmsItems.map((item) => ({
            label: item.label,
            href: item.href,
            children: item.children?.filter((c) => c.visible).map((c) => ({ label: c.label, href: c.href })),
          }))
        : headerNav,
      utility: cmsUtility && cmsUtility.length > 0 ? cmsUtility.map((i) => ({ label: i.label, href: i.href })) : utilityNav,
    };
  },
  footerColumns: async () => (await getCmsFooterNav()) ?? footerNav,
  // Links to our key corridors on every customer page (search engines weigh
  // site-wide internal links). Only while the corridor pages are live.
  async footerCorridors() {
    const [cfg, corridors] = await Promise.all([getSendMoneyConfig(), getCorridors()]);
    return cfg.enabled ? regionCorridors('east-africa', corridors).slice(0, 6) : [];
  },
};

/** Corporate site: static menus, so a CMS edit to the customer menus never changes it. */
export const companySite: SiteVariant = {
  home: routes.company.path,
  brand: { name: company.legalName, sub: 'Corporate' },
  cta: { label: 'Customer site', href: routes.home.path },
  otherSite: { label: 'Customer site', href: routes.home.path },
  menus: async () => ({ nav: companyHeaderNav, utility: companyUtilityNav }),
  footerColumns: async () => companyFooterNav,
  footerCorridors: async () => [],
};
