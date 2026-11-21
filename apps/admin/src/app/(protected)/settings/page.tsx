import { WEB_URL_FOR_BROWSER } from '@/lib/env';
import { load, requireSession } from '@/lib/page';
import { ErrorBox, PageHeader, AccessDenied } from '@/components/page';
import { apiGetSettings } from '@/features/settings/api';
import { settingJson } from '@/features/settings/codec';
import { ANNOUNCEMENT_KEYS, APPLICATION_KEYS, DEFAULT_DRAFT_TIMEOUT_MINUTES, MAX_ANNOUNCEMENTS } from '@wdlc/shared/public-site/settings';
import { SettingRow } from '@/features/settings/controls';
import SiteFeatures from '@/features/settings/website/SiteFeatures';
import BrandFeatures from '@/features/settings/website/BrandFeatures';
import SocialProfiles from '@/features/settings/website/SocialProfiles';
import AnnouncementSettings from '@/features/settings/website/AnnouncementSettings';
import type { AnnouncementConfig } from '@/features/settings/types';
import { canOpen, paths } from '@/lib/routes';

export default async function WebsiteSettingsPage() {
  const { user } = await requireSession();
  if (!canOpen(user, paths.settings)) return <AccessDenied user={user} />;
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

  const draftTimeout = settings.find((s) => s.key === APPLICATION_KEYS.draftTimeoutMinutes) ?? {
    key: APPLICATION_KEYS.draftTimeoutMinutes,
    value: String(DEFAULT_DRAFT_TIMEOUT_MINUTES),
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader title="Website Settings">
        Maintenance mode, the Send Money widget, notices, the agent application form and social profiles for the public site.
      </PageHeader>
      <ErrorBox>{error}</ErrorBox>
      <SiteFeatures settings={settings} siteUrl={WEB_URL_FOR_BROWSER} />
      <AnnouncementSettings initial={announcements} />
      <div className="bg-white rounded-xl border border-gray-200 px-6 py-2">
        <SettingRow
          setting={draftTimeout}
          label="Application draft timeout (minutes)"
          description="How long an unfinished agent application is kept before it expires."
        />
      </div>
      <BrandFeatures settings={settings} />
      <SocialProfiles settings={settings} />
    </div>
  );
}
