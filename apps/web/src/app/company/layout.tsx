import SiteNav from '@/components/SiteNav';
import Footer from '@/components/Footer';
import { companySite } from '@/lib/site-variants';

// Corporate site (/company): about, compliance program, newsroom, licenses.
// Static corporate navigation; cross-links back to the customer site.
export default function CompanyLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteNav site={companySite} />
      {children}
      <Footer site={companySite} />
    </>
  );
}
