import { redirect } from 'next/navigation';
import { can } from '@/lib/permissions';
import { load, requireSession } from '@/lib/page';
import { PageHeader } from '@/components/page';
import { apiGetSettings, apiGetSystemStatus } from '@/features/settings/api';
import AdvancedSettings from '@/features/settings/system/AdvancedSettings';
import SystemStatusBoard from '@/features/settings/system/SystemStatusBoard';
import { paths } from '@/lib/routes';

export default async function SystemSettingsPage() {
  const { user } = await requireSession();
  if (!can(user, 'viewSystemSettings')) redirect(paths.settings);

  // Either both cards have data or neither does; each renders fine without.
  const { data } = await load(() => Promise.all([apiGetSystemStatus(), apiGetSettings()]));

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader title="System">Server configuration health and advanced settings.</PageHeader>
      {data && <SystemStatusBoard status={data[0]} />}
      <AdvancedSettings initialSettings={data?.[1] ?? []} />
    </div>
  );
}
