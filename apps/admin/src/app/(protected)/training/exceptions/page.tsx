import { can } from '@/lib/permissions';
import { load, requireSession } from '@/lib/page';
import { ErrorBox, PageHeader, AccessDenied } from '@/components/page';
import { apiListExceptions } from '@/features/training/api';
import { loadTargets } from '@/features/training/targets';
import ExceptionsManager from '@/features/training/ExceptionsManager';
import { canOpen, paths } from '@/lib/routes';

export default async function ExceptionsPage() {
  const { user } = await requireSession();
  if (!canOpen(user, paths.trainingExceptions)) return <AccessDenied user={user} />;
  const { data, error } = await load(() => Promise.all([apiListExceptions(), loadTargets()]));
  const [exceptions, targets] = data ?? [[], { courses: [], agents: [] }];

  return (
    <div className="space-y-6">
      <PageHeader title="Training Exceptions">
        Documented, approved deviations from a training requirement. A waiver or equivalency excuses the learner;
        an extension moves their deadline. Only approved, unexpired exceptions affect compliance.
      </PageHeader>
      <ErrorBox>{error}</ErrorBox>
      <ExceptionsManager
        initialExceptions={exceptions}
        {...targets}
        canDecide={can(user, 'decideTrainingExceptions')}
        canRequest={can(user, 'requestTrainingExceptions')}
      />
    </div>
  );
}
