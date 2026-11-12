import { routes, corridorPath, regionPath, hiddenPaths, type SiteVariant } from '@/lib/routes';
import Link from 'next/link';
import { company, NMLS_RECORD_URL } from '@/lib/company';
import { footerNav, companyFooterNav } from '@/lib/site';
import { getCmsFooterNav } from '@/lib/cms';
import { getCorridors } from '@/lib/corridors';
import { getSendMoneyConfig } from '@/lib/send-money-config';
import { regionCorridors } from '@/lib/regions';
import { getSocialLinks } from '@/lib/social';
import { getFeatures } from '@/lib/site-features';

export default async function Footer({ variant = 'us' }: { variant?: SiteVariant }) {
  const year = new Date().getFullYear();
  const isCompany = variant === 'company';
  // Customer site: CMS-managed footer columns when present, else the static
  // defaults. Corporate site: always the static corporate columns. Links to
  // pages switched off in admin are left out of both.
  const hidden = hiddenPaths(await getFeatures());
  const columns = (isCompany ? companyFooterNav : ((await getCmsFooterNav()) ?? footerNav))
    .map((col) => ({ ...col, links: col.links.filter((l) => !hidden.has(l.href)) }))
    .filter((col) => col.links.length > 0);
  // Links to our key corridors on every customer page (search engines weigh
  // site-wide internal links). Only shown while the corridor pages are live.
  const [cfg, corridors, social] = await Promise.all([getSendMoneyConfig(), getCorridors(), getSocialLinks()]);
  const keyCorridors = !isCompany && cfg.enabled ? regionCorridors('east-africa', corridors).slice(0, 6) : [];

  return (
    <footer className="footer">
      <div className="shell">
        <div className="footer-grid">
          <div>
            <strong>{isCompany ? company.legalName : company.shortName}</strong>
            <span className="footer-brand-sub">{company.tagline}</span>
            <p style={{ marginBottom: '12px' }}>
              {company.address.line1}<br />
              {company.address.city}, {company.address.state} {company.address.zip}
            </p>
            <p>
              <a href={`tel:${company.tollFree}`}>{company.tollFree}</a><br />
              <a href={`mailto:${company.email}`}>{company.email}</a>
            </p>
          </div>

          {columns.map((col) => (
            <nav key={col.title}>
              <span className="footer-col-label">{col.title}</span>
              <div className="footer-links">
                {col.links.map((link) => (
                  <Link key={`${col.title}-${link.href}-${link.label}`} href={link.href}>{link.label}</Link>
                ))}
              </div>
            </nav>
          ))}
        </div>

        {keyCorridors.length > 0 && (
          <nav aria-label="Send money to" className="footer-corridors">
            <span className="footer-col-label">Send money to</span>
            {keyCorridors.map((c) => (
              <Link key={c.slug} href={corridorPath(c.slug)}>{c.name}</Link>
            ))}
            <Link href={regionPath('east-africa')}>East Africa</Link>
            <Link href={regionPath('africa')}>Africa</Link>
            <Link href={routes.sendMoney.path}>All countries</Link>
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
          <p style={{ margin: 0 }}>
            {company.legalName} · NMLS #{company.nmls} ·{' '}
            <a href={NMLS_RECORD_URL} target="_blank" rel="noopener noreferrer">
              Verify on NMLS
            </a>
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'center' }}>
            <span>&copy; {year} {company.legalName}</span>
            <Link href={routes.privacy.path}>Privacy</Link>
            <Link href={routes.cookies.path}>Cookies</Link>
            <Link href={routes.electronicCommunications.path}>E-Sign Consent</Link>
            <Link href={routes.terms.path}>Terms</Link>
            <Link href={routes.accessibility.path}>Accessibility</Link>
            <Link href={routes.licenses.path}>Licenses &amp; Regulatory Disclosures</Link>
            <Link href={isCompany ? routes.home.path : routes.company.path}>{isCompany ? 'Customer site' : 'Corporate'}</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
