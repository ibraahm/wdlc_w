import RegionPage, { regionMetadata } from '../_region/RegionPage';

export const generateMetadata = () => regionMetadata('east-africa');

export default function Page() {
  return <RegionPage slug="east-africa" />;
}
