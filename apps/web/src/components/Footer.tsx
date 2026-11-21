import { routes, corridorPath, regionPath, hiddenPaths } from '@/lib/routes';
import Link from 'next/link';
import { company, NMLS_RECORD_URL } from '@/lib/company';
import type { SiteVariant } from '@/lib/site-variants';
import { getSocialLinks } from '@/lib/social';
import { getFeatures } from '@/lib/site-features';

export default async function Footer({ site }: { site: SiteVariant }) {
  const year = new Date().getFullYear();
  const [features, allColumns, keyCorridors, social] = await Promise.all([
    getFeatures(),
    site.footerColumns(),
    site.footerCorridors(),
    getSocialLinks(),
  ]);
  // Links to pages switched off in admin are left out.
  const hidden = hiddenPaths(features);
  const columns = allColumns
    .map((col) => ({ ...col, links: col.links.filter((l) => !hidden.has(l.href)) }))
    .filter((col) => col.links.length > 0);

  return (
    <footer className="footer">
      <div className="shell">
        <div className="footer-id">
          <div>
            <strong>{site.brand.name}</strong>
            <span className="footer-brand-sub">{company.tagline}</span>
          </div>
          <address className="not-italic">
            <p>
              {company.address.line1}<br />
              {company.address.city}, {company.address.state} {company.address.zip}
            </p>
            <p>
              <a href={`tel:${company.tollFree}`}>{company.tollFree}</a><br />
              <a href={`mailto:${company.email}`}>{company.email}</a>
            </p>
          </address>
        </div>

        <div className="footer-grid">
          {columns.map((col) => (
            <nav key={col.title}>
              <span className="footer-col-label">{col.title}</span>
              <div className="footer-links">
                {col.links.map((link) => (
                  <Link prefetch={false} key={`${col.title}-${link.href}-${link.label}`} href={link.href}>{link.label}</Link>
                ))}
              </div>
            </nav>
          ))}
        </div>

        {keyCorridors.length > 0 && (
          <nav aria-label="Send money to" className="footer-corridors">
            <span className="footer-col-label">Send money to</span>
            {keyCorridors.map((c) => (
              <Link prefetch={false} key={c.slug} href={corridorPath(c.slug)}>{c.name}</Link>
            ))}
            <Link prefetch={false} href={regionPath('east-africa')}>East Africa</Link>
            <Link prefetch={false} href={regionPath('africa')}>Africa</Link>
            <Link prefetch={false} href={routes.sendMoney.path}>All countries</Link>
          </nav>
        )}

        {social.length > 0 && (
          <nav aria-label="Follow World Direct Link" className="footer-corridors">
            <span className="footer-col-label">Follow us</span>
            {social.map((l) => (
              <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer me">{l.label}</a>
            ))}
          </nav>
        )}

        <div className="footer-bottom">
          <p>
            {company.legalName} · NMLS #{company.nmls} ·{' '}
            <a href={NMLS_RECORD_URL} target="_blank" rel="noopener noreferrer">
              Verify on NMLS
            </a>
          </p>
          <div className="footer-legal">
            <span>&copy; {year} {company.legalName}</span>
            <Link prefetch={false} href={routes.privacy.path}>Privacy</Link>
            <Link prefetch={false} href={routes.cookies.path}>Cookies</Link>
            <Link prefetch={false} href={routes.electronicCommunications.path}>E-Sign Consent</Link>
            <Link prefetch={false} href={routes.terms.path}>Terms</Link>
            <Link prefetch={false} href={routes.accessibility.path}>Accessibility</Link>
            <Link prefetch={false} href={routes.licenses.path}>Licenses &amp; Regulatory Disclosures</Link>
            <Link prefetch={false} href={site.otherSite.href}>{site.otherSite.label}</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
