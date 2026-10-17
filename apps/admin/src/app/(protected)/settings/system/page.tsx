import { getSession } from '@/lib/auth';
import { apiGetSettings, apiGetSystemStatus, type Setting, type SystemStatus } from '@/lib/api';
import { redirect } from 'next/navigation';
import { AdvancedSettings } from '@/components/SettingsManager';
import SystemStatusBoard from '@/components/SystemStatusBoard';

export const dynamic = 'force-dynamic';

// Server health and raw settings - Super Admin only. Never shows secret values.
export default async function SystemSettingsPage() {
  const session = await getSession();
  if (!session) redirect('/login');
  if (session.user.role !== 'SUPER_ADMIN') redirect('/settings');

  let status: SystemStatus | null = null;
  let settings: Setting[] = [];
  try {
    [status, settings] = await Promise.all([apiGetSystemStatus(session.accessToken), apiGetSettings(session.accessToken)]);
  } catch {
    /* each card handles missing data */
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="admin-page-title">System</h1>
        <p className="admin-page-sub">Server configuration health and advanced settings.</p>
      </div>
      {status && <SystemStatusBoard status={status} />}
      <AdvancedSettings initialSettings={settings} />
    </div>
  );
}
