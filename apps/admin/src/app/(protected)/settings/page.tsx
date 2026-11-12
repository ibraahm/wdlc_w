import { WEB_URL_FOR_BROWSER } from '@/lib/env';
import { load, requireSession } from '@/lib/page';
import { ErrorBox, PageHeader } from '@/components/page';
import { apiGetSettings } from '@/features/settings/api';
import { settingJson } from '@/features/settings/codec';
import { ANNOUNCEMENT_KEYS } from '@/features/settings/keys';
import { SiteFeatures, BrandFeatures, SocialProfiles } from '@/features/settings/SettingsManager';
import AnnouncementSettings from '@/features/settings/AnnouncementSettings';
import type { AnnouncementConfig } from '@/features/settings/types';

const MAX_ANNOUNCEMENTS = 3;

export default async function WebsiteSettingsPage() {
  await requireSession();
  const { data, error } = await load(apiGetSettings);
  const settings = data ?? [];

  // Prefer the `announcements` array; fall back to the legacy single `announcement`.
  let announcements: Partial<AnnouncementConfig>[] | null = null;
  const list = settingJson(settings, ANNOUNCEMENT_KEYS.list);
  const single = settingJson(settings, ANNOUNCEMENT_KEYS.legacySingle);
  if (Array.isArray(list)) {
    announcements = list.filter((a) => a && typeof a === 'object').slice(0, MAX_ANNOUNCEMENTS);
  } else if (single && typeof single === 'object') {
    announcements = [single];
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader title="Website Settings">
        Maintenance mode, the Send Money widget, notices and social profiles for the public site.
      </PageHeader>
      <ErrorBox>{error}</ErrorBox>
      <SiteFeatures settings={settings} siteUrl={WEB_URL_FOR_BROWSER} />
      <AnnouncementSettings initial={announcements} />
      <BrandFeatures settings={settings} />
      <SocialProfiles settings={settings} />
    </div>
  );
}
