import { load, requireSession } from '@/lib/page';
import { ErrorBox, PageHeader } from '@/components/page';
import { apiListAssignments } from '@/features/training/api';
import { loadTargets } from '@/features/training/targets';
import AssignmentsManager from '@/features/training/AssignmentsManager';

export default async function AssignmentsPage() {
  await requireSession();
  const { data, error } = await load(() => Promise.all([apiListAssignments(), loadTargets()]));
  const [assignments, targets] = data ?? [[], { courses: [], agents: [] }];

  return (
    <div className="space-y-6">
      <PageHeader title="Training Assignments">
        Assign required training to an agent or a branch with a reason and deadline. This is layered on top of
        audience targeting — assignments add rationale and due dates, and the reason is shown to the learner and
        recorded for audit.
      </PageHeader>
      <ErrorBox>{error}</ErrorBox>
      <AssignmentsManager initialAssignments={assignments} {...targets} />
    </div>
  );
}
