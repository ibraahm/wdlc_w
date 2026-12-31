import { CustomPage, customPageMetadata, customPath } from '@/components/ManagedPage';

// Pages made in the admin console's page builder. The site's own pages, and
// the ones generated from data, are more specific routes and answer first.
type Props = { params: { slug: string[] } };

export const generateMetadata = ({ params }: Props) => customPageMetadata(customPath('company', params.slug));

export default function Page({ params }: Props) {
  return <CustomPage path={customPath('company', params.slug)} />;
}
