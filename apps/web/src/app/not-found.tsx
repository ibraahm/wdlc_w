import { routes } from '@/lib/routes';
import Link from 'next/link';
import SiteNav from '@/components/SiteNav';
import Footer from '@/components/Footer';
import { usSite } from '@/lib/site-variants';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Page not found' };

// Rendered inside the root layout, which no longer carries the header and
// footer (those belong to the /us and /company section layouts), so this page
// brings its own. It uses the customer-site chrome and sends people to /us.
export default function NotFound() {
  return (
    <div className="site-us">
      <a className="skip-link" href="#main">Skip to main content</a>
      <SiteNav site={usSite} />
      <main id="main" className="page-hero min-h-[50vh]">
        <div className="shell">
          <div className="eyebrow"><span /><p>404</p></div>
          <h1>Page not found</h1>
          <p>
            Sorry, we couldn&rsquo;t find the page you&rsquo;re looking for.
          </p>
          <div className="button-row">
            <Link className="button" href={routes.home.path}>Customer site</Link>
            <Link className="button button-secondary" href={routes.findAgent.path}>Find an agent</Link>
            <Link className="button button-secondary" href={routes.company.path}>Corporate</Link>
          </div>
        </div>
      </main>
      <Footer site={usSite} />
    </div>
  );
}
