import { load, requireSession } from '@/lib/page';
import { PageHeader } from '@/components/page';
import { Alert } from '@/components/ui/Alert';
import AccessDenied from '@/components/AccessDenied';
import { apiListAllSubmissions } from '@/features/submissions/api';
import { isOpenSubmission } from '@/features/submissions/status';
import SubmissionsInbox from '@/features/submissions/SubmissionsInbox';
import { readSubmissionsView, canOpen, paths } from '@/lib/routes';

export default async function WebsiteSubmissionsPage({ searchParams }: { searchParams?: { view?: string } }) {
  const { user } = await requireSession();
  if (!canOpen(user, paths.submissions)) return <AccessDenied user={user} />;
  const view = readSubmissionsView(searchParams);

  // Archived submissions are only fetched on the Archived tab.
  const { data: rows, error } = await load(() => apiListAllSubmissions(view === 'archived'));

  const open = (rows ?? []).filter((r) => isOpenSubmission(r.submission));
  const closed = (rows ?? []).filter((r) => !isOpenSubmission(r.submission));
  const counts = view === 'archived' ? { archived: rows?.length ?? 0 } : { open: open.length, closed: closed.length };
  const visible = view === 'open' ? open : view === 'closed' ? closed : rows ?? [];

  return (
    <div className="space-y-6">
      <PageHeader title="Submissions" description="Contact, claim and support messages and agent applications from the website. Reply by email or add internal notes." />
      {rows ? (
        <SubmissionsInbox view={view} rows={visible} counts={counts} currentUser={user.name} />
      ) : (
        <Alert tone="danger">{error}</Alert>
      )}
    </div>
  );
}
