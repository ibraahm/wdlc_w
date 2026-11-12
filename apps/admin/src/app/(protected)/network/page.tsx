import { load, requireSession } from '@/lib/page';
import { ErrorBox, PageHeader } from '@/components/page';
import { apiListNetworkCountries } from '@/features/network/api';
import NetworkManager from '@/features/network/NetworkManager';

export default async function NetworkPage() {
  await requireSession();
  const { data, error } = await load(apiListNetworkCountries);

  return (
    <div className="space-y-6">
      <PageHeader title="Network Map Countries">
        Manage the payout destinations shown on the interactive global network map.
        Each country can have one or more payout types (Cash Collection, Mobile Money, Bank Transfer).
      </PageHeader>
      {data ? <NetworkManager countries={data} /> : <ErrorBox>{error}</ErrorBox>}
    </div>
  );
}
