import RegionPage, { regionMetadata } from '../_region/RegionPage';

export const metadata = regionMetadata('east-africa');

export default function Page() {
  return <RegionPage slug="east-africa" />;
}
