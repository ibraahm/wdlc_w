import { can } from '@/lib/permissions';
import { load, requireSession } from '@/lib/page';
import { ErrorBox, PageHeader, AccessDenied } from '@/components/page';
import { apiListNetworkCountries } from '@/features/network/api';
import NetworkManager from '@/features/network/NetworkManager';
import { canOpen, paths } from '@/lib/routes';

export default async function NetworkPage() {
  const { user } = await requireSession();
  if (!canOpen(user, paths.network)) return <AccessDenied user={user} />;
  const { data, error } = await load(apiListNetworkCountries);

  return (
    <div className="space-y-6">
      <PageHeader title="Network Map Countries">
        Manage the payout destinations shown on the interactive global network map.
        Each country can have one or more payout types (Cash Collection, Mobile Money, Bank Transfer).
      </PageHeader>
      {data ? <NetworkManager countries={data} canDelete={can(user, 'deleteContent')} /> : <ErrorBox>{error}</ErrorBox>}
    </div>
  );
}
