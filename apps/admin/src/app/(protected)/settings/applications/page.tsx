import { getSession } from '@/lib/auth';
import { apiGetSettings, type Setting } from '@/lib/api';
import { redirect } from 'next/navigation';
import { SettingRow } from '@/components/SettingsManager';
import LetterheadSettings from '@/components/LetterheadSettings';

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
  // Stored as JSON strings (brand.logo is a data URL).
  const text = (key: string): string | null => {
    try {
      const v = JSON.parse(settings.find((s) => s.key === key)?.value ?? 'null');
      return typeof v === 'string' && v ? v : null;
    } catch {
      return null;
    }
  };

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
        <SettingRow
          setting={row('application.draftTimeoutMinutes', '30')}
          label="Application draft timeout (minutes)"
          description="How long an unfinished agent application is kept before it expires."
        />
      </div>
      <LetterheadSettings logo={text('brand.logo')} address={text('brand.address') ?? ''} />
    </div>
  );
}
