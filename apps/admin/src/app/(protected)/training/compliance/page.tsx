import { formatDate, formatDateTime } from '@/lib/format';
import { load, requireSession } from '@/lib/page';
import { ErrorBox, PageHeader, StatCard as Stat, AccessDenied } from '@/components/page';
import { apiComplianceSummary, apiListCourses } from '@/features/training/api';
import EvidenceExport from '@/features/training/EvidenceExport';
import { canOpen, paths } from '@/lib/routes';

export default async function CompliancePage() {
  const { user } = await requireSession();
  if (!canOpen(user, paths.trainingCompliance)) return <AccessDenied user={user} />;
  const { data, error } = await load(() => Promise.all([apiComplianceSummary(), apiListCourses()]));
  const [summary, courses] = data ?? [null, []];
  const fmtDate = (d: string | null) => formatDate(d) ?? '—';

  return (
    <div className="space-y-6">
      <PageHeader title="Compliance Dashboard">
        Completion posture across required training, plus a downloadable, regulator-ready evidence packet.
        {summary && <> Generated {formatDateTime(summary.generatedAt)}.</>}
      </PageHeader>

      <ErrorBox>{error}</ErrorBox>

      {summary && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <Stat label="Required courses" value={summary.totals.courses} />
            <Stat label="Completion" value={`${summary.totals.completionPct}%`} />
            <Stat label="Completed" value={`${summary.totals.completed}/${summary.totals.required}`} />
            <Stat label="Overdue" value={summary.totals.overdue} tone={summary.totals.overdue > 0 ? 'red' : undefined} />
            <Stat label="Excused" value={summary.totals.excused} />
            <Stat label="Stale content" value={summary.totals.staleCourses} tone={summary.totals.staleCourses > 0 ? 'yellow' : undefined} />
          </div>

          <EvidenceExport courses={courses.map((c) => ({ id: c.id, title: c.title }))} />

          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b border-gray-100">
                  <th scope="col" className="p-3 font-medium">Course</th>
                  <th scope="col" className="p-3 font-medium">Required</th>
                  <th scope="col" className="p-3 font-medium">Completion</th>
                  <th scope="col" className="p-3 font-medium">Overdue</th>
                  <th scope="col" className="p-3 font-medium">Ack</th>
                  <th scope="col" className="p-3 font-medium">Due</th>
                  <th scope="col" className="p-3 font-medium">Content</th>
                  <th scope="col" className="p-3 font-medium text-right">Certificate</th>
                </tr>
              </thead>
              <tbody>
                {summary.courses.length === 0 && (
                  <tr><td colSpan={8} className="p-4 text-gray-500">No published courses.</td></tr>
                )}
                {summary.courses.map((c) => (
                  <tr key={c.id} className="border-b border-gray-50">
                    <td className="p-3">
                      <div className="text-gray-800 font-medium">{c.title}</div>
                      <div className="text-xs text-gray-500">{c.category}</div>
                    </td>
                    <td className="p-3 text-gray-600">{c.requiredCount}</td>
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <div className="w-24 h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div className={`h-full ${c.completionPct >= 100 ? 'bg-green-500' : 'bg-amber-400'}`} style={{ width: `${c.completionPct}%` }} />
                        </div>
                        <span className="text-xs text-gray-600">{c.completedCount}/{c.requiredCount} ({c.completionPct}%)</span>
                      </div>
                    </td>
                    <td className="p-3">
                      {c.overdueCount > 0
                        ? <span className="text-xs px-2 py-0.5 rounded-full bg-red-50 text-red-700">{c.overdueCount} overdue</span>
                        : <span className="text-gray-500">—</span>}
                    </td>
                    <td className="p-3 text-gray-600">{c.requireAck ? `${c.ackCount}/${c.requiredCount} (${c.ackPct}%)` : <span className="text-gray-500">n/a</span>}</td>
                    <td className="p-3 text-gray-600">{fmtDate(c.dueAt)}</td>
                    <td className="p-3">
                      {c.stale
                        ? <span className="text-xs px-2 py-0.5 rounded-full bg-amber-50 text-amber-700" title={`Effective ${fmtDate(c.versionEffectiveAt)}`}>Review due</span>
                        : <span className="text-xs text-gray-500">{fmtDate(c.versionEffectiveAt)}</span>}
                    </td>
                    <td className="p-3 text-right">
                      <a href={`/api/training/course-certificate/${c.courseId}`} target="_blank" rel="noopener noreferrer" className="text-xs text-gray-600 hover:text-gray-900 underline" title="Preview the completion certificate for this course">Preview</a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
