import { getSession } from '@/lib/auth';
import { apiGetSettings, type Setting } from '@/lib/api';
import { redirect } from 'next/navigation';
import { SiteFeatures, BrandFeatures, SocialProfiles } from '@/components/SettingsManager';
import AnnouncementSettings, { type AnnouncementConfig } from '@/components/AnnouncementSettings';

export const dynamic = 'force-dynamic';

// Settings stored as JSON, sometimes double-encoded by older saves.
function parseSetting(raw?: string): unknown {
  if (!raw) return null;
  try {
    let parsed: unknown = JSON.parse(raw);
    if (typeof parsed === 'string') parsed = JSON.parse(parsed);
    return parsed;
  } catch {
    return null;
  }
}

export default async function WebsiteSettingsPage() {
  const session = await getSession();
  if (!session) redirect('/login');

  let settings: Setting[] = [];
  let fetchError = '';
  try {
    settings = await apiGetSettings(session.accessToken);
  } catch (err) {
    fetchError = err instanceof Error ? err.message : 'Failed to load settings';
  }

  // Prefer the `announcements` array; fall back to the legacy single `announcement`.
  let announcements: Partial<AnnouncementConfig>[] | null = null;
  const annArr = parseSetting(settings.find((s) => s.key === 'announcements')?.value);
  if (Array.isArray(annArr)) {
    announcements = annArr.filter((a) => a && typeof a === 'object').slice(0, 3) as Partial<AnnouncementConfig>[];
  } else {
    const single = parseSetting(settings.find((s) => s.key === 'announcement')?.value);
    if (single && typeof single === 'object') announcements = [single as Partial<AnnouncementConfig>];
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="admin-page-title">Website Settings</h1>
        <p className="admin-page-sub">Maintenance mode, the Send Money widget, notices and social profiles for the public site.</p>
      </div>
      {fetchError && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{fetchError}</div>
      )}
      <SiteFeatures settings={settings} siteUrl={process.env.NEXT_PUBLIC_WEB_URL || process.env.WEB_URL || ''} />
      <AnnouncementSettings initial={announcements} />
      <BrandFeatures settings={settings} />
      <SocialProfiles settings={settings} />
    </div>
  );
}
