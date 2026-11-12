import { load, requireSession } from '@/lib/page';
import { ErrorBox, PageHeader, AccessDenied } from '@/components/page';
import { apiListOfficeRequests } from '@/features/requests/api';
import { isOpenRequest } from '@/features/requests/status';
import RequestsQueue from '@/features/requests/RequestsQueue';
import { canOpen, paths } from '@/lib/routes';

export default async function RequestsPage() {
  const { user } = await requireSession();
  if (!canOpen(user, paths.requests)) return <AccessDenied user={user} />;
  const { data: rows, error } = await load(apiListOfficeRequests);
  const open = (rows ?? []).filter(isOpenRequest).length;

  return (
    <div className="space-y-6">
      <PageHeader title="Agent Requests">
        Risk assessments, location due diligence, checklists and photo submissions from agents in your region.
        {open > 0 ? ` ${open} open.` : ' All caught up.'}
      </PageHeader>
      {rows ? <RequestsQueue rows={rows} /> : <ErrorBox>{error}</ErrorBox>}
    </div>
  );
}
