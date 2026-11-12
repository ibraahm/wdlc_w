import { load, requireSession } from '@/lib/page';
import { ErrorBox, PageHeader, AccessDenied } from '@/components/page';
import { apiTrainingReport, apiListCourses, apiTrainingCompletions } from '@/features/training/api';
import TrainingReports from '@/features/training/TrainingReports';
import { canOpen, paths } from '@/lib/routes';

export default async function TrainingReportsPage() {
  const { user } = await requireSession();
  if (!canOpen(user, paths.trainingReports)) return <AccessDenied user={user} />;
  const { data, error } = await load(() => Promise.all([apiTrainingReport(), apiListCourses(), apiTrainingCompletions()]));

  return (
    <div className="space-y-6">
      <PageHeader title="Training Reports &amp; Score Tracking">
        Auditable proof of who completed each course and quiz, with scores. Filter all completions,
        by state, or by agent (branch), and export to CSV for compliance records.
      </PageHeader>
      {data ? (
        <TrainingReports report={data[0]} courses={data[1]} initialCompletions={data[2]} />
      ) : (
        <ErrorBox>{error}</ErrorBox>
      )}
    </div>
  );
}
