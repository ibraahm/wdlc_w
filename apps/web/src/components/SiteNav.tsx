import { routes, hiddenPaths } from '@/lib/routes';
import Link from 'next/link';
import {
  headerNav,
  utilityNav,
  companyHeaderNav,
  companyUtilityNav,
  company,
  type NavNode,
} from '@/lib/site';
import { getCmsNav, getCmsUtilityNav, type CmsNavItem } from '@/lib/cms';
import { getFeatures } from '@/lib/site-features';

export type SiteVariant = 'us' | 'company';

function toNavNodes(items: CmsNavItem[]): NavNode[] {
  return items.map((item) => ({
    label: item.label,
    href: item.href,
    children: item.children?.filter((c) => c.visible).map((c) => ({ label: c.label, href: c.href })),
  }));
}

// Two sites, one header component. The customer site (/us) takes its menus from
// the CMS when the admin has configured them; the corporate site (/company) uses
// the static corporate set so a CMS edit to the customer menu never changes it.
// Links to pages switched off in admin (site-features) are left out of both.
export default async function SiteNav({ variant = 'us' }: { variant?: SiteVariant }) {
  const isCompany = variant === 'company';
  let nav: NavNode[] = isCompany ? companyHeaderNav : headerNav;
  let utility: { label: string; href: string }[] = isCompany ? companyUtilityNav : utilityNav;

  if (!isCompany) {
    const [cmsItems, cmsUtility] = await Promise.all([getCmsNav(), getCmsUtilityNav()]);
    if (cmsItems && cmsItems.length > 0) nav = toNavNodes(cmsItems);
    if (cmsUtility && cmsUtility.length > 0) utility = cmsUtility.map((i) => ({ label: i.label, href: i.href }));
  }

  const hidden = hiddenPaths(await getFeatures());
  nav = nav
    .filter((n) => !hidden.has(n.href))
    .map((n) => (n.children ? { ...n, children: n.children.filter((c) => !hidden.has(c.href)) } : n));
  utility = utility.filter((u) => !hidden.has(u.href));

  const home = isCompany ? routes.company.path : routes.home.path;

  return (
    <>
      <div className="utility-bar" aria-label="Utility navigation">
        {utility.map((item) => (
          <Link key={item.href} href={item.href}>{item.label}</Link>
        ))}
      </div>

      <header className="site-header">
        <Link className="brand" href={home} aria-label="Home">
          <span className="brand-main">{isCompany ? company.legalName : company.shortName}</span>
          <span className="brand-sub">{isCompany ? 'Corporate' : company.tagline}</span>
        </Link>

        <nav className="nav-links" aria-label="Primary navigation">
          {nav.map((item) =>
            item.children && item.children.length > 0 ? (
              <div className="nav-item" key={item.href}>
                <Link href={item.href}>{item.label}</Link>
                <div className="nav-dropdown">
                  {item.children.map((child) => (
                    <Link key={child.href} href={child.href}>{child.label}</Link>
                  ))}
                </div>
              </div>
            ) : (
              <Link key={item.href} href={item.href}>{item.label}</Link>
            )
          )}
        </nav>

        {isCompany ? (
          <Link className="nav-cta" href={routes.home.path}>Customer site</Link>
        ) : (
          <Link className="nav-cta" href={routes.findAgent.path}>Find an Agent</Link>
        )}

        <button
          className="menu-button"
          type="button"
          aria-label="Open menu"
          aria-expanded="false"
          data-menu-button
        >
          <span />
          <span />
          <span />
        </button>
      </header>

      <div className="mobile-panel" data-mobile-panel>
        {nav.map((item) => (
          <div key={item.href}>
            <Link href={item.href}>{item.label}</Link>
            {item.children && item.children.length > 0 && (
              <div className="mobile-sub" style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px', paddingLeft: '16px' }}>
                {item.children.map((child) => (
                  <Link key={child.href} href={child.href}>{child.label}</Link>
                ))}
              </div>
            )}
          </div>
        ))}
        <div>
          <Link href={isCompany ? routes.home.path : routes.company.path}>{isCompany ? 'Customer site' : 'Corporate'}</Link>
        </div>
      </div>
    </>
  );
}
