import SiteNav from '@/components/SiteNav';
import Footer from '@/components/Footer';
import { usSite } from '@/lib/site-variants';

// Customer site (/us): the agent-guidance experience. Navigation and footer are
// the task-focused customer set (CMS-managed when the admin has configured it).
export default function UsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteNav site={usSite} />
      {children}
      <Footer site={usSite} />
    </>
  );
}
