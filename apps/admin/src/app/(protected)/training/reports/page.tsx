import { load, requireSession } from '@/lib/page';
import { ErrorBox, PageHeader } from '@/components/page';
import { apiTrainingReport, apiListCourses, apiTrainingCompletions } from '@/features/training/api';
import TrainingReports from '@/features/training/TrainingReports';

export default async function TrainingReportsPage() {
  await requireSession();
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
