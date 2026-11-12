import { can } from '@/lib/permissions';
import { load, requireSession } from '@/lib/page';
import { ErrorBox, PageHeader, AccessDenied } from '@/components/page';
import { apiListDDFiles, apiDDDashboard } from '@/features/dd/api';
import DDFilesManager from '@/features/dd/DDFilesManager';
import { canOpen, paths } from '@/lib/routes';

export default async function AgentDDPage() {
  const { user } = await requireSession();
  if (!canOpen(user, paths.dd)) return <AccessDenied user={user} />;
  const [files, summary] = await Promise.all([
    load(apiListDDFiles),
    can(user, 'viewDDSummary') ? load(apiDDDashboard) : null,
  ]);

  return (
    <div className="space-y-6">
      <PageHeader title="Due Diligence">
        Track each agent file from onboarding through ongoing review, including checklist status, risk, expiries, and next review dates.
      </PageHeader>
      <ErrorBox>{summary?.error && `Document summary unavailable: ${summary.error}`}</ErrorBox>
      {files.data ? (
        <DDFilesManager initialFiles={files.data} dashboard={summary?.data ?? null} canCreate={can(user, 'editDDFiles')} />
      ) : (
        <ErrorBox>{files.error}</ErrorBox>
      )}
    </div>
  );
}
