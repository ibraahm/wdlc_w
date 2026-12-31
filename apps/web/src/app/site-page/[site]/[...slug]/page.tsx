import { CustomPage, customPageMetadata, customPath } from '@/components/ManagedPage';

type Props = { params: { site: string; slug: string[] } };

export const generateMetadata = ({ params }: Props) => customPageMetadata(customPath(params.site, params.slug));

export default function Page({ params }: Props) {
  return <CustomPage path={customPath(params.site, params.slug)} />;
}
