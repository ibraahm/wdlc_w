import { notFound } from 'next/navigation';
import Newsroom, { newsroomMetadata, type Filter } from '../../_newsroom/Newsroom';

// Reached as /company/news?type=news|press (rewritten in next.config.mjs).
type Params = { filter: Exclude<Filter, 'all'> };

const FILTERS: Params['filter'][] = ['news', 'press'];

// Both views are built ahead of time. Any other value is refused below rather
// than with `dynamicParams = false`: with that setting Next answers 404 for
// these two as well once their cached copy has been refreshed by an admin
// save (revalidateTag), and goes on doing so until the next deploy.
export const generateStaticParams = (): Params[] => FILTERS.map((filter) => ({ filter }));

export const metadata = newsroomMetadata;

export default function Page({ params }: { params: Params }) {
  if (!FILTERS.includes(params.filter)) notFound();
  return <Newsroom filter={params.filter} />;
}
