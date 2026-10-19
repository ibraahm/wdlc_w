import Link from 'next/link';
import { footerNav, company, NMLS_RECORD_URL } from '@/lib/site';
import { getCmsFooterNav } from '@/lib/cms';
import { getCorridors } from '@/lib/corridors';
import { getSendMoneyConfig } from '@/lib/send-money-config';
import { regionCorridors } from '@/lib/regions';
import { getSocialLinks } from '@/lib/social';
import { getFeatures, hiddenHrefs } from '@/lib/site-features';

export default async function Footer() {
  const year = new Date().getFullYear();
  // CMS-managed footer columns when present; otherwise the static defaults.
  // Links to pages switched off in admin are left out.
  const hidden = hiddenHrefs(await getFeatures());
  const columns = ((await getCmsFooterNav()) ?? footerNav)
    .map((col) => ({ ...col, links: col.links.filter((l) => !hidden.has(l.href)) }))
    .filter((col) => col.links.length > 0);
  // Links to our key corridors on every page (search engines weigh site-wide
  // internal links). Only shown while the corridor pages are live.
  const [cfg, corridors, social] = await Promise.all([getSendMoneyConfig(), getCorridors(), getSocialLinks()]);
  const keyCorridors = cfg.enabled ? regionCorridors('east-africa', corridors).slice(0, 6) : [];

  return (
    <footer className="footer">
      <div className="shell">
        <div className="footer-grid">
          <div>
            <strong>{company.shortName}</strong>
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
              <Link key={c.slug} href={`/send-money/${c.slug}`}>{c.name}</Link>
            ))}
            <Link href="/send-money/east-africa">East Africa</Link>
            <Link href="/send-money/africa">Africa</Link>
            <Link href="/send-money">All countries</Link>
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
            <Link href="/privacy">Privacy</Link>
            <Link href="/legal/cookies">Cookies</Link>
            <Link href="/legal/electronic-communications">E-Sign Consent</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/accessibility">Accessibility</Link>
            <Link href="/licenses">Licenses &amp; Regulatory Disclosures</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
