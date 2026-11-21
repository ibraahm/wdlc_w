import { hiddenPaths } from '@/lib/routes';
import Link from 'next/link';
import type { SiteVariant } from '@/lib/site-variants';
import { getFeatures } from '@/lib/site-features';
import { company, NMLS_RECORD_URL } from '@/lib/company';

// Links to pages switched off in admin (site-features) are left out.
export default async function SiteNav({ site }: { site: SiteVariant }) {
  const [menus, features] = await Promise.all([site.menus(), getFeatures()]);
  const hidden = hiddenPaths(features);
  const nav = menus.nav
    .filter((n) => !hidden.has(n.href))
    .map((n) => (n.children ? { ...n, children: n.children.filter((c) => !hidden.has(c.href)) } : n));
  const utility = menus.utility.filter((u) => !hidden.has(u.href));

  return (
    <>
      <nav className="utility-bar" aria-label="Utility navigation">
        <a className="utility-license" href={NMLS_RECORD_URL} target="_blank" rel="noopener noreferrer">
          Licensed money transmitter · NMLS ID {company.nmls}
        </a>
        {utility.map((item) => (
          <Link prefetch={false} key={item.href} href={item.href}>{item.label}</Link>
        ))}
      </nav>

      <header className="site-header">
        <Link prefetch={false} className="brand" href={site.home} aria-label="Home">
          <span className="brand-main">{site.brand.name}</span>
          <span className="brand-sub">{site.brand.sub}</span>
        </Link>

        <nav className="nav-links" aria-label="Primary navigation">
          {nav.map((item) =>
            item.children && item.children.length > 0 ? (
              <div className="nav-item" key={item.href}>
                <Link prefetch={false} href={item.href}>{item.label}</Link>
                <div className="nav-dropdown">
                  {item.children.map((child) => (
                    <Link prefetch={false} key={child.href} href={child.href}>{child.label}</Link>
                  ))}
                </div>
              </div>
            ) : (
              <Link prefetch={false} key={item.href} href={item.href}>{item.label}</Link>
            )
          )}
        </nav>

        <Link prefetch={false} className="button" href={site.cta.href}>{site.cta.label}</Link>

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

        <div className="mobile-panel" data-mobile-panel>
        {nav.map((item) => (
          <div key={item.href}>
            <Link prefetch={false} href={item.href}>{item.label}</Link>
            {item.children && item.children.length > 0 && (
              <div className="mobile-sub">
                {item.children.map((child) => (
                  <Link prefetch={false} key={child.href} href={child.href}>{child.label}</Link>
                ))}
              </div>
            )}
          </div>
        ))}
        <div>
          <Link prefetch={false} href={site.otherSite.href}>{site.otherSite.label}</Link>
        </div>
        </div>
      </header>
    </>
  );
}
