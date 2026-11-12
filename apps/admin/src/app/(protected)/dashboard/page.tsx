import Link from 'next/link';
import { timeAgo } from '@/lib/format';
import { can } from '@/lib/permissions';
import { load, requireSession, type Loaded } from '@/lib/page';
import { AccessDenied, ErrorBox, PageHeader } from '@/components/page';
import { apiGetAuditLog } from '@/features/audit/api';
import { apiDashboardSummary } from '@/features/dashboard/api';
import { actionLabel } from '@/features/audit/labels';
import { paths, tellerApplicationsPath, canOpen } from '@/lib/routes';

/** A dashboard figure that links to its page only for roles that can open that page. */
function Tile({ user, page, href = page, className, children }: {
  user: { role: string };
  /** The page in the route table whose access rule decides whether this is a link. */
  page: string;
  href?: string;
  className: string;
  children: React.ReactNode;
}) {
  return canOpen(user, page) ? <Link href={href} className={className}>{children}</Link> : <div className={className}>{children}</div>;
}

export default async function DashboardPage() {
  const { user } = await requireSession();
  if (!canOpen(user, paths.dashboard)) return <AccessDenied user={user} />;

  // The audit log is served to fewer roles than the dashboard; the others get no activity feed.
  const [summary, activity] = await Promise.all([
    load(apiDashboardSummary),
    can(user, 'viewAuditLog') ? load(() => apiGetAuditLog({ take: 12 })) : null,
  ]);

  const header = (
    <PageHeader title="Dashboard">
      Welcome back, {user.name}. Here&apos;s the state of the business at a glance.
    </PageHeader>
  );
  const activityFeed = activity && <RecentActivity activity={activity} />;

  if (!summary.data) {
    return (
      <div className="space-y-8">
        {header}
        <ErrorBox>Dashboard figures unavailable: {summary.error}</ErrorBox>
        {activityFeed}
      </div>
    );
  }
  const s = summary.data;

  const kpis = [
    { label: 'Applications to review', value: s.applications.pending, page: paths.applications, tone: 'blue' as const, sub: `${s.applications.total} total` },
    { label: 'Active branches', value: s.branches.active, page: paths.branches, tone: 'green' as const, sub: 'live' },
    { label: 'Teller applications', value: s.tellerApplicationsPending, page: paths.applications, href: tellerApplicationsPath, tone: 'amber' as const, sub: 'pending review' },
    { label: 'Open submissions', value: s.submissionsOpen, page: paths.submissions, tone: 'purple' as const, sub: 'awaiting reply' },
  ] as { label: string; value: number; page: string; href?: string; tone: string; sub: string }[];
  const kpiTone: Record<string, string> = {
    blue: 'border-blue-200 bg-blue-50 text-blue-900',
    green: 'border-green-200 bg-green-50 text-green-900',
    amber: 'border-amber-200 bg-amber-50 text-amber-900',
    purple: 'border-purple-200 bg-purple-50 text-purple-900',
    red: 'border-red-200 bg-red-50 text-red-900',
    gray: 'border-smoke bg-white text-navy',
  };

  const pipeline = [
    { label: 'Application', value: s.pipeline.application },
    { label: 'Under review', value: s.pipeline.underReview },
    { label: 'DD in progress', value: s.pipeline.ddInProgress },
    { label: 'Active', value: s.pipeline.active },
  ];

  const attention = [
    { label: 'DD documents expired', value: s.dd.expired, tone: 'red' as const },
    { label: 'DD reviews due', value: s.dd.reviewsDue, tone: 'amber' as const },
    { label: 'DD documents expiring', value: s.dd.expiring, tone: 'amber' as const },
    { label: 'DD documents missing', value: s.dd.missing, tone: 'gray' as const },
  ].filter((a) => a.value > 0);
  const attnTone: Record<string, string> = {
    red: 'bg-red-50 border-red-200 text-red-800',
    amber: 'bg-amber-50 border-amber-200 text-amber-800',
    gray: 'bg-gray-50 border-gray-200 text-gray-700',
  };

  return (
    <div className="space-y-8">
      {header}

      <section aria-labelledby="kpi-heading">
        <h2 id="kpi-heading" className="admin-section-title">Key metrics</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {kpis.map((k) => (
            <Tile key={k.label} user={user} page={k.page} href={k.href} className={`rounded-xl border p-4 transition-shadow hover:shadow-sm ${kpiTone[k.tone]}`}>
              <div className="text-3xl font-bold">{k.value}</div>
              <div className="mt-1 text-xs font-semibold">{k.label}</div>
              <div className="mt-0.5 text-[11px] opacity-70">{k.sub}</div>
            </Tile>
          ))}
        </div>
      </section>

      <section aria-labelledby="pipeline-heading">
        <h2 id="pipeline-heading" className="admin-section-title">Agent onboarding pipeline</h2>
        <div className="flex flex-wrap items-stretch gap-2">
          {pipeline.map((stage, i) => (
            <div key={stage.label} className="flex items-center gap-2">
              <Tile user={user} page={paths.dd} className="min-w-[120px] rounded-xl border border-smoke bg-white p-4 text-center transition-shadow hover:shadow-sm">
                <div className="text-2xl font-bold text-navy">{stage.value}</div>
                <div className="mt-1 text-xs font-medium text-charcoal/60">{stage.label}</div>
              </Tile>
              {i < pipeline.length - 1 && <span className="text-charcoal/30" aria-hidden>&rarr;</span>}
            </div>
          ))}
          {(s.pipeline.suspended > 0 || s.pipeline.terminated > 0) && (
            <div className="ml-auto flex items-center gap-3 self-center text-xs text-charcoal/50">
              {s.pipeline.suspended > 0 && <span>Suspended: <strong>{s.pipeline.suspended}</strong></span>}
              {s.pipeline.terminated > 0 && <span>Terminated: <strong>{s.pipeline.terminated}</strong></span>}
            </div>
          )}
        </div>
      </section>

      <section aria-labelledby="attention-heading">
        <h2 id="attention-heading" className="admin-section-title">Needs attention</h2>
        {attention.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {attention.map((a) => (
              <Tile key={a.label} user={user} page={paths.dd} className={`rounded-xl border p-4 transition-shadow hover:shadow-sm ${attnTone[a.tone]}`}>
                <div className="text-2xl font-bold">{a.value}</div>
                <div className="mt-1 text-xs font-medium">{a.label}</div>
              </Tile>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-green-200 bg-green-50 px-5 py-4 text-sm text-green-800">
            All clear. No expiring documents, reviews due, or unverified users.
          </div>
        )}
      </section>

      {activityFeed}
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
