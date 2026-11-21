import RegionPage, { regionMetadata } from '../_region/RegionPage';

export const metadata = regionMetadata('africa');

export default function Page() {
  return <RegionPage slug="africa" />;
}
