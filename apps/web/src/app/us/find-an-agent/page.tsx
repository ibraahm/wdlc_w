import ManagedPage, { managedMetadata } from '@/components/ManagedPage';
import FindAgentBody, { type FindAgentQuery } from './_body';

export const generateMetadata = () => managedMetadata('findAgent');

// The ?to=/?payout=/?q= params are user-flow context, not distinct pages: the
// canonical points every variant at the clean URL so crawlers don't index duplicates.
export default function Page({ searchParams }: { searchParams?: FindAgentQuery }) {
  return <ManagedPage pageKey="findAgent" modules={{ 'findAgent.body': <FindAgentBody searchParams={searchParams} /> }} />;
}
