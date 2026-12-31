import SiteNav from '@/components/SiteNav';
import Footer from '@/components/Footer';
import { companySite, usSite } from '@/lib/site-variants';

// Pages made in the admin console's page builder are served from here. Their
// public address is /us/... or /company/...: the middleware rewrites a request
// for a live one to this route (lib/custom-pages.ts) and refuses a request
// that names this route directly. This layout gives them the header and
// footer of the site they belong to, as app/us and app/company do for the
// pages built in code.
export default function SitePageLayout({ children, params }: { children: React.ReactNode; params: { site: string } }) {
  const company = params.site === 'company';
  const site = company ? companySite : usSite;
  return (
    <div className={company ? 'site-company' : 'site-us'}>
      <a className="skip-link" href="#main">Skip to main content</a>
      <SiteNav site={site} />
      <main id="main">{children}</main>
      <Footer site={site} />
    </div>
  );
}
