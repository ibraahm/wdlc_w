import RegionPage, { regionMetadata } from '@/components/RegionPage';

export const generateMetadata = () => regionMetadata('east-africa');

export default function Page() {
  return <RegionPage slug="east-africa" />;
}
