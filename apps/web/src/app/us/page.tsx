import ManagedPage, { managedMetadata } from '@/components/ManagedPage';
import JsonLd from '@/components/JsonLd';
import { websiteJsonLd } from '@/lib/seo-schema';
import { HOME_MODULES } from '@/page-modules/home';

export const generateMetadata = () => managedMetadata('home');

export default function Page() {
  return <ManagedPage pageKey="home" parts={HOME_MODULES} before={<JsonLd data={websiteJsonLd()} />} />;
}
