import { can } from '@/lib/permissions';
import { load, requireSession } from '@/lib/page';
import { ErrorBox, PageHeader, AccessDenied } from '@/components/page';
import { apiListPartners } from '@/features/partners/api';
import PartnersManager from '@/features/partners/PartnersManager';
import { canOpen, paths } from '@/lib/routes';

export default async function PartnersPage() {
  const { user } = await requireSession();
  if (!canOpen(user, paths.partners)) return <AccessDenied user={user} />;
  const { data, error } = await load(apiListPartners);

  return (
    <div className="space-y-6">
      <PageHeader title="Partners">
        Manage correspondent, banking, and technology partners shown on the public
        Partners page. Changes take effect immediately.
      </PageHeader>
      {data ? <PartnersManager partners={data} canDelete={can(user, 'deleteContent')} /> : <ErrorBox>{error}</ErrorBox>}
    </div>
  );
}
