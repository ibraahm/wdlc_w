import Link from 'next/link';
import { footerNav, companyFooterNav, company } from '@/lib/site';
import { getCmsFooterNav } from '@/lib/cms';
import type { SiteVariant } from './SiteNav';

export default async function Footer({ variant = 'us' }: { variant?: SiteVariant }) {
  const year = new Date().getFullYear();
  const isCompany = variant === 'company';
  // Customer site: CMS-managed footer columns when present, else the static
  // defaults. Corporate site: always the static corporate columns.
  const columns = isCompany ? companyFooterNav : ((await getCmsFooterNav()) ?? footerNav);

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

        <div className="footer-bottom">
          <p style={{ margin: 0 }}>
            {company.legalName} · NMLS #{company.nmls} ·{' '}
            <a href="https://www.nmlsconsumeraccess.org" target="_blank" rel="noopener noreferrer">
              Verify on NMLS
            </a>
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'center' }}>
            <span>&copy; {year} {company.legalName}</span>
            <Link href="/us/privacy">Privacy</Link>
            <Link href="/us/legal/cookies">Cookies</Link>
            <Link href="/us/legal/electronic-communications">E-Sign Consent</Link>
            <Link href="/us/terms">Terms</Link>
            <Link href="/us/accessibility">Accessibility</Link>
            <Link href="/company/licenses">Licenses &amp; Regulatory Disclosures</Link>
            <Link href={isCompany ? '/us' : '/company'}>{isCompany ? 'Customer site' : 'Corporate'}</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
