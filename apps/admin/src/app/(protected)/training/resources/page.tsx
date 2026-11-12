import { load, requireSession } from '@/lib/page';
import { ErrorBox, PageHeader } from '@/components/page';
import { apiListTrainingResources } from '@/features/training/api';
import ResourcesManager from '@/features/training/ResourcesManager';

export default async function TrainingResourcesPage() {
  await requireSession();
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
