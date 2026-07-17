import { getSession } from '@/lib/auth';
import { apiGetSettings, apiGetSystemStatus, apiGetMfaStatus, type SystemStatus } from '@/lib/api';
import { redirect } from 'next/navigation';
import SettingsManager from '@/components/SettingsManager';
import AnnouncementSettings, { type AnnouncementConfig } from '@/components/AnnouncementSettings';
import SystemStatusBoard from '@/components/SystemStatusBoard';
import IntegrationsSettings from '@/components/IntegrationsSettings';
import TwoFactorSettings from '@/components/TwoFactorSettings';
import ChangePasswordForm from '@/components/ChangePasswordForm';

export default async function SettingsPage() {
  const session = await getSession();
  if (!session) redirect('/login');

  let settings: Awaited<ReturnType<typeof apiGetSettings>> = [];
  let fetchError = '';

  try {
    settings = await apiGetSettings(session.accessToken);
  } catch (err) {
    fetchError = err instanceof Error ? err.message : 'Failed to load settings';
  }

  // Announcements are edited in their own panel; parse the array (new key)
  // with a fallback to the legacy single `announcement`, and keep both keys
  // out of the raw key/value list below.
  const parseSetting = (raw?: string): unknown => {
    if (!raw) return null;
    try {
      let parsed: unknown = JSON.parse(raw);
      if (typeof parsed === 'string') parsed = JSON.parse(parsed);
      return parsed;
    } catch {
      return null;
    }
  };
  let announcements: Partial<AnnouncementConfig>[] | null = null;
  const annArr = parseSetting(settings.find((s) => s.key === 'announcements')?.value);
  if (Array.isArray(annArr)) {
    announcements = annArr.filter((a) => a && typeof a === 'object').slice(0, 3) as Partial<AnnouncementConfig>[];
  } else {
    const single = parseSetting(settings.find((s) => s.key === 'announcement')?.value);
    if (single && typeof single === 'object') announcements = [single as Partial<AnnouncementConfig>];
  }
  const otherSettings = settings.filter((s) => !['announcement', 'announcements', 'docusign.enabled'].includes(s.key));

  // DocuSign on/off (default on when unset).
  const dsRow = settings.find((s) => s.key === 'docusign.enabled');
  let docusignEnabled = true;
  if (dsRow) {
    try {
      let v: unknown = JSON.parse(dsRow.value);
      if (typeof v === 'string') v = JSON.parse(v);
      docusignEnabled = v !== false;
    } catch {
      docusignEnabled = true;
    }
  }
  const canManage = ['SUPER_ADMIN', 'COMPLIANCE_OFFICER', 'MANAGER'].includes(session.user.role);

  let mfaEnabled = false;
  try {
    mfaEnabled = (await apiGetMfaStatus(session.accessToken)).enabled;
  } catch {
    mfaEnabled = false;
  }

  // System/integration health is SUPER_ADMIN-only and never includes secrets.
  let systemStatus: SystemStatus | null = null;
  if (session.user.role === 'SUPER_ADMIN') {
    try {
      systemStatus = await apiGetSystemStatus(session.accessToken);
    } catch {
      systemStatus = null;
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-500 text-sm mt-1">Manage site-wide configuration and your account.</p>
      </div>

      {fetchError && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {fetchError}
        </div>
      )}

      {systemStatus && <SystemStatusBoard status={systemStatus} />}

      {canManage && <IntegrationsSettings docusignEnabled={docusignEnabled} />}

      <AnnouncementSettings initial={announcements} />

      <SettingsManager initialSettings={otherSettings} />

      {/* Your account - 2FA + change password */}
      <TwoFactorSettings enabled={mfaEnabled} />

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="font-semibold text-gray-900 text-sm mb-1">Your password</h2>
        <p className="text-xs text-gray-500 mb-4">
          Signed in as {session.user.email}. Choose a strong password you don&apos;t use elsewhere.
        </p>
        <ChangePasswordForm />
      </div>
    </div>
  );
}
