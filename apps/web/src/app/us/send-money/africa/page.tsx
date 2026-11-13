import RegionPage, { regionMetadata } from '../_region/RegionPage';

export const generateMetadata = () => regionMetadata('africa');

export default function Page() {
  return <RegionPage slug="africa" />;
}
