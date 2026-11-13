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
    <>
      <SiteNav site={usSite} />
      <main className="page-hero" style={{ minHeight: '60vh' }}>
        <div className="shell" style={{ textAlign: 'center' }}>
          <div className="eyebrow" style={{ justifyContent: 'center' }}><span /><p>404</p></div>
          <h1>Page not found</h1>
          <p style={{ margin: '20px auto 0' }}>
            Sorry, we couldn&rsquo;t find the page you&rsquo;re looking for.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '18px', justifyContent: 'center', marginTop: '40px' }}>
            <Link className="button button-gold" href={routes.home.path}>Customer site</Link>
            <Link className="button button-ghost" href={routes.findAgent.path}>Find an agent</Link>
            <Link className="button button-ghost" href={routes.company.path}>Corporate</Link>
          </div>
        </div>
      </main>
      <Footer site={usSite} />
    </>
  );
}
