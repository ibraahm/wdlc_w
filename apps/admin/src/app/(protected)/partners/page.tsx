import { load, requireSession } from '@/lib/page';
import { ErrorBox, PageHeader } from '@/components/page';
import { apiListPartners } from '@/features/partners/api';
import PartnersManager from '@/features/partners/PartnersManager';

export default async function PartnersPage() {
  await requireSession();
  const { data, error } = await load(apiListPartners);

  return (
    <div className="space-y-6">
      <PageHeader title="Partners">
        Manage correspondent, banking, and technology partners shown on the public
        Partners page. Changes take effect immediately.
      </PageHeader>
      {data ? <PartnersManager partners={data} /> : <ErrorBox>{error}</ErrorBox>}
    </div>
  );
}
