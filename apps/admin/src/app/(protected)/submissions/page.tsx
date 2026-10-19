import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { apiListAllSubmissions } from '@/lib/api';
import SubmissionsInbox, { type InboxView, type Row } from '@/components/SubmissionsInbox';

export const dynamic = 'force-dynamic';

const isOpen = (s: Row['submission']) => !['RESPONDED', 'CLOSED'].includes(s.status || 'NEW');

export default async function WebsiteSubmissionsPage({ searchParams }: { searchParams?: { view?: string } }) {
  const session = await getSession();
  if (!session) redirect('/login');

  const view: InboxView = searchParams?.view === 'archived' ? 'archived' : searchParams?.view === 'closed' ? 'closed' : 'open';

  // Archived submissions are only fetched on the Archived tab.
  let rows: Row[] = [];
  let error = '';
  try {
    rows = await apiListAllSubmissions(session.accessToken, view === 'archived');
  } catch (err) {
    error = err instanceof Error ? err.message : 'Failed to load website submissions';
  }

  const open = rows.filter((r) => isOpen(r.submission));
  const closed = rows.filter((r) => !isOpen(r.submission));
  const counts = view === 'archived' ? { archived: rows.length } : { open: open.length, closed: closed.length };
  const visible = view === 'open' ? open : view === 'closed' ? closed : rows;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="admin-page-title">Submissions</h1>
        <p className="admin-page-sub">Contact, claim and support messages from the website. Reply by email or add internal notes.</p>
      </div>

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      ) : (
        <SubmissionsInbox view={view} rows={visible} counts={counts} currentUser={session.user.name} />
      )}
    </div>
  );
}
