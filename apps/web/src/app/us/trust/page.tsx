import JsonLd from '@/components/JsonLd';
import ManagedPage, { managedMetadata } from '@/components/ManagedPage';
import { routes } from '@/lib/routes';
import { breadcrumbJsonLd } from '@/lib/seo-schema';

export const generateMetadata = () => managedMetadata('trust');

export default function Page() {
  return (
    <ManagedPage
      pageKey="trust"
      before={<JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: routes.home.path }, { name: 'Trust & Safety', path: routes.trust.path }])} />}
    />
  );
}
