import { getSession } from '@/lib/auth';
import { apiGetSettings, type Setting } from '@/lib/api';
import { redirect } from 'next/navigation';
import { SettingRow } from '@/components/SettingsManager';

export const dynamic = 'force-dynamic';

export default async function ApplicationSettingsPage() {
  const session = await getSession();
  if (!session) redirect('/login');

  let settings: Setting[] = [];
  let fetchError = '';
  try {
    settings = await apiGetSettings(session.accessToken);
  } catch (err) {
    fetchError = err instanceof Error ? err.message : 'Failed to load settings';
  }
  const row = (key: string, fallback: string): Setting => settings.find((s) => s.key === key) ?? { key, value: fallback };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="admin-page-title">Application Settings</h1>
        <p className="admin-page-sub">How agent applications are kept and printed.</p>
      </div>
      {fetchError && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{fetchError}</div>
      )}
      <div className="bg-white rounded-xl border border-gray-200 px-6 py-2">
        <SettingRow setting={row('application.draftTimeoutMinutes', '30')} />
        <SettingRow setting={row('brand.address', '""')} />
      </div>
    </div>
  );
}
