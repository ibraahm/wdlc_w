import { load, requireSession } from '@/lib/page';
import { ErrorBox, PageHeader } from '@/components/page';
import { apiListDDFiles, apiDDDashboard } from '@/features/dd/api';
import DDFilesManager from '@/features/dd/DDFilesManager';

export default async function AgentDDPage() {
  await requireSession();
  const { data, error } = await load(() => Promise.all([apiListDDFiles(), apiDDDashboard()]));

  return (
    <div className="space-y-6">
      <PageHeader title="Due Diligence">
        Track each agent file from onboarding through ongoing review, including checklist status, risk, expiries, and next review dates.
      </PageHeader>
      {data ? <DDFilesManager initialFiles={data[0]} dashboard={data[1]} /> : <ErrorBox>{error}</ErrorBox>}
    </div>
  );
}
