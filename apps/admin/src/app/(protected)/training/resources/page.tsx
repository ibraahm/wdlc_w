import { load, requireSession } from '@/lib/page';
import { ErrorBox, PageHeader, AccessDenied } from '@/components/page';
import { apiListTrainingResources } from '@/features/training/api';
import ResourcesManager from '@/features/training/ResourcesManager';
import { canOpen, paths } from '@/lib/routes';

export default async function TrainingResourcesPage() {
  const { user } = await requireSession();
  if (!canOpen(user, paths.trainingResources)) return <AccessDenied user={user} />;
  const { data, error } = await load(apiListTrainingResources);

  return (
    <div className="space-y-6">
      <PageHeader title="Resource Management">
        Reference documents and links for agents and tellers, with the same targeting as courses
        (everyone, by state, or by agent). Portal users acknowledge each resource - an auditable
        record that they opened it.
      </PageHeader>
      {data ? <ResourcesManager resources={data} /> : <ErrorBox>{error}</ErrorBox>}
    </div>
  );
}
