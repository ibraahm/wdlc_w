import Link from 'next/link';
import { timeAgo } from '@/lib/format';
import { can } from '@/lib/permissions';
import { load, requireSession, type Loaded } from '@/lib/page';
import { PageHeader } from '@/components/page';
import { StatBody } from '@/components/ui/Stat';
import { Alert } from '@/components/ui/Alert';
import AccessDenied from '@/components/AccessDenied';
import { Card } from '@/components/ui/Card';
import { FROM_SM, Table } from '@/components/ui/Table';
import { cx } from '@/components/ui/cx';
import { apiGetAuditLog } from '@/features/audit/api';
import { apiDashboardSummary } from '@/features/dashboard/api';
import { actionLabel } from '@/features/audit/labels';
import { paths, canOpen } from '@/lib/routes';

export default async function DashboardPage() {
  const { user } = await requireSession();
  if (!canOpen(user, paths.dashboard)) return <AccessDenied user={user} />;

  // The audit log is served to Administrators only; Editors get no activity feed.
  const [summary, activity] = await Promise.all([
    load(apiDashboardSummary),
    can(user, 'viewAuditLog') ? load(() => apiGetAuditLog({ take: 12 })) : null,
  ]);
  const s = summary.data;

  const tiles = s && [
    { label: 'Open submissions', value: s.submissions.open, href: paths.submissions, sub: 'awaiting reply' },
    { label: 'Published news', value: s.news.published, href: paths.news, sub: `${s.news.drafts} in draft` },
    { label: 'Active agent locations', value: s.locations.active, href: paths.locations, sub: `${s.locations.inactive} hidden` },
  ];
  const shortcuts = SHORTCUTS.filter((sc) => canOpen(user, sc.href));

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" description={<>Welcome back, {user.name}. Here&apos;s the website at a glance.</>} />

      {tiles ? (
        <section aria-label="Overview" className="grid gap-4 sm:grid-cols-3">
          {tiles.map((t) => (
            <Link key={t.label} href={t.href} className="stat">
              <StatBody label={t.label} value={t.value.toLocaleString('en-US')} sub={t.sub} />
            </Link>
          ))}
        </section>
      ) : (
        <Alert tone="danger">Dashboard figures unavailable: {summary.error}</Alert>
      )}

      <div className={cx('grid items-start gap-6', activity && 'lg:grid-cols-[minmax(0,1fr)_320px]')}>
        {activity && <RecentActivity activity={activity} />}
        <Card title="Shortcuts">
          <ul className={cx('grid gap-2', !activity && 'sm:grid-cols-2')}>
            {shortcuts.map((sc) => (
              <li key={sc.href}>
                <Link href={sc.href} className="flex items-center justify-between gap-3 rounded border px-4 py-3 transition-colors hover:border-navy hover:bg-navy-50">
                  <span>
                    <span className="cell-title block">{sc.label}</span>
                    <span className="cell-sub block">{sc.hint}</span>
                  </span>
                  <span aria-hidden="true" className="text-muted">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

// Links to the screens the team opens most; each is shown only to roles that may open it.
const SHORTCUTS = [
  { href: paths.submissions, label: 'Answer submissions', hint: 'Messages and agent applications' },
  { href: paths.news, label: 'Write a news post', hint: 'News and press releases' },
  { href: paths.locations, label: 'Update agent locations', hint: 'The public agent map' },
  { href: paths.navigation, label: 'Edit website menus', hint: 'Header, utility bar and footer' },
];

function RecentActivity({ activity }: { activity: Loaded<Awaited<ReturnType<typeof apiGetAuditLog>>> }) {
  const auditItems = activity.data?.items ?? [];
  return (
    <Card
      title="Recent activity"
      flush
      actions={<Link href={paths.audit} className="btn btn-secondary btn-sm">View audit log</Link>}
    >
      {activity.error ? (
        <Alert tone="danger" className="m-4">Recent activity unavailable: {activity.error}</Alert>
      ) : auditItems.length === 0 ? (
        <p className="empty-note">No activity yet.</p>
      ) : (
        <Table caption="Recent activity" columns={[{ label: 'Action' }, { label: 'By', className: FROM_SM }, { label: 'When', className: 'text-right' }]}>
          {auditItems.map((entry) => (
            <tr key={entry.id}>
              <td className="font-medium">{actionLabel(entry.action)}</td>
              <td className={`${FROM_SM} text-muted`}>{entry.admin?.name ?? entry.admin?.email ?? entry.agent?.email ?? '-'}</td>
              <td className="text-right text-muted whitespace-nowrap">{timeAgo(entry.createdAt)}</td>
            </tr>
          ))}
        </Table>
      )}
    </Card>
  );
}
