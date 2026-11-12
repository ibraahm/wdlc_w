import { load, requireSession } from '@/lib/page';
import { ErrorBox, PageHeader } from '@/components/page';
import { apiListLocations } from '@/features/locations/api';
import LocationsManager from '@/features/locations/LocationsManager';

export default async function AgentsPage() {
  await requireSession();
  const { data, error } = await load(apiListLocations);

  return (
    <div className="space-y-6">
      <PageHeader title="Agent Locations">
        Manage the locations shown on the public map. Add entries manually, import a CSV or Excel file, then keep status and coordinates current.
      </PageHeader>
      {data ? <LocationsManager locations={data} /> : <ErrorBox>{error}</ErrorBox>}
    </div>
  );
}
