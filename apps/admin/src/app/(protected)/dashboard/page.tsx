import Link from 'next/link';
import { timeAgo } from '@/lib/format';
import { can } from '@/lib/permissions';
import { load, requireSession, type Loaded } from '@/lib/page';
import { AccessDenied, ErrorBox, PageHeader } from '@/components/page';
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
    { label: 'Open submissions', value: s.submissions.open, href: paths.submissions, tone: 'border-purple-200 bg-purple-50 text-purple-900', sub: 'awaiting reply' },
    { label: 'Published news', value: s.news.published, href: paths.news, tone: 'border-blue-200 bg-blue-50 text-blue-900', sub: `${s.news.drafts} in draft` },
    { label: 'Active agent locations', value: s.locations.active, href: paths.locations, tone: 'border-green-200 bg-green-50 text-green-900', sub: `${s.locations.inactive} hidden` },
    { label: 'Website visits', value: s.visits.last7Days, href: paths.analytics, tone: 'border-amber-200 bg-amber-50 text-amber-900', sub: 'last 7 days' },
  ];

  return (
    <div className="space-y-8">
      <PageHeader title="Dashboard">
        Welcome back, {user.name}. Here&apos;s the website at a glance.
      </PageHeader>

      {tiles ? (
        <section aria-labelledby="overview-heading">
          <h2 id="overview-heading" className="admin-section-title">Overview</h2>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {tiles.map((t) => (
              <Link key={t.label} href={t.href} className={`rounded-xl border p-4 transition-shadow hover:shadow-sm ${t.tone}`}>
                <div className="text-3xl font-bold">{t.value.toLocaleString('en-US')}</div>
                <div className="mt-1 text-xs font-semibold">{t.label}</div>
                <div className="mt-0.5 text-[11px] opacity-70">{t.sub}</div>
              </Link>
            ))}
          </div>
        </section>
      ) : (
        <ErrorBox>Dashboard figures unavailable: {summary.error}</ErrorBox>
      )}

      {activity && <RecentActivity activity={activity} />}
    </div>
  );
}

function RecentActivity({ activity }: { activity: Loaded<Awaited<ReturnType<typeof apiGetAuditLog>>> }) {
  const auditItems = activity.data?.items ?? [];
  return (
    <section aria-labelledby="recent-activity-heading">
      <h2 id="recent-activity-heading" className="admin-section-title">Recent activity</h2>
      <div className="overflow-hidden rounded-xl border border-smoke bg-white">
        {activity.error ? (
          <ErrorBox className="m-4">Recent activity unavailable: {activity.error}</ErrorBox>
        ) : auditItems.length === 0 ? (
          <p className="py-8 text-center text-sm text-charcoal/50">No activity yet.</p>
        ) : (
          <table className="min-w-full divide-y divide-smoke">
            <thead>
              <tr className="bg-ivory">
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-charcoal/50">Action</th>
                <th className="hidden px-6 py-3 text-left text-xs font-semibold uppercase text-charcoal/50 md:table-cell">By</th>
                <th className="px-6 py-3 text-right text-xs font-semibold uppercase text-charcoal/50">When</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-smoke">
              {auditItems.map((entry) => (
                <tr key={entry.id} className="transition-colors hover:bg-ivory/60">
                  <td className="px-6 py-3 text-sm font-medium text-navy">{actionLabel(entry.action)}</td>
                  <td className="hidden px-6 py-3 text-sm text-charcoal/60 md:table-cell">
                    {entry.admin?.name ?? entry.admin?.email ?? entry.agent?.email ?? '-'}
                  </td>
                  <td className="whitespace-nowrap px-6 py-3 text-right text-sm text-charcoal/50">{timeAgo(entry.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
