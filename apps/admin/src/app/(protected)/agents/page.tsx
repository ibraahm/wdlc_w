import { load, requireSession } from '@/lib/page';
import { PageHeader } from '@/components/page';
import { Alert } from '@/components/ui/Alert';
import AccessDenied from '@/components/AccessDenied';
import { apiListLocations } from '@/features/locations/api';
import LocationsManager from '@/features/locations/LocationsManager';
import { canOpen, paths } from '@/lib/routes';

export default async function AgentsPage() {
  const { user } = await requireSession();
  if (!canOpen(user, paths.locations)) return <AccessDenied user={user} />;
  const { data, error } = await load(apiListLocations);

  return data ? (
    <LocationsManager locations={data} head={HEAD} />
  ) : (
    <div className="space-y-6">
      <PageHeader {...HEAD} />
      <Alert tone="danger">{error}</Alert>
    </div>
  );
}

const HEAD = {
  title: 'Agent Locations',
  description: 'Manage the locations shown on the public map. Add entries manually, import a CSV or Excel file, then keep status and coordinates current.',
};
