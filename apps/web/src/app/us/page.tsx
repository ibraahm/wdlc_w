import JsonLd from '@/components/JsonLd';
import ManagedPage, { managedMetadata } from '@/components/ManagedPage';
import { websiteJsonLd } from '@/lib/seo-schema';

export const generateMetadata = () => managedMetadata('home');

export default function Page() {
  return <ManagedPage pageKey="home" before={<JsonLd data={websiteJsonLd()} />} />;
}
