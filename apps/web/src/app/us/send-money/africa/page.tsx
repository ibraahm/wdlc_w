import RegionPage, { regionMetadata } from '@/components/RegionPage';

export const generateMetadata = () => regionMetadata('africa');

export default function Page() {
  return <RegionPage slug="africa" />;
}
