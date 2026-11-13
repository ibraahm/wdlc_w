import Newsroom, { newsroomMetadata, type Filter } from '../../_newsroom/Newsroom';

// Reached as /company/news?type=news|press (rewritten in next.config.mjs).
type Params = { filter: Exclude<Filter, 'all'> };

export const dynamicParams = false;
export const generateStaticParams = (): Params[] => [{ filter: 'news' }, { filter: 'press' }];

export const generateMetadata = ({ params }: { params: Params }) => newsroomMetadata(params.filter);

export default function Page({ params }: { params: Params }) {
  return <Newsroom filter={params.filter} />;
}
