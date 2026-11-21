import SiteNav from '@/components/SiteNav';
import Footer from '@/components/Footer';
import { usSite } from '@/lib/site-variants';

// Customer site (/us): the agent-guidance experience. Navigation and footer are
// the task-focused customer set (CMS-managed when the admin has configured it).
export default function UsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="site-us">
      <a className="skip-link" href="#main">Skip to main content</a>
      <SiteNav site={usSite} />
      <main id="main">{children}</main>
      <Footer site={usSite} />
    </div>
  );
}
