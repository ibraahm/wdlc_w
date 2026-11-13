import { WEB_URL_FOR_BROWSER } from '@/lib/env';
import { load, requireSession } from '@/lib/page';
import { ErrorBox, PageHeader, AccessDenied, ReadOnlyUnless } from '@/components/page';
import { apiGetSettings } from '@/features/settings/api';
import { settingJson } from '@/features/settings/codec';
import { ANNOUNCEMENT_KEYS, MAX_ANNOUNCEMENTS } from '@wdlc/shared/public-site/settings';
import SiteFeatures from '@/features/settings/website/SiteFeatures';
import BrandFeatures from '@/features/settings/website/BrandFeatures';
import SocialProfiles from '@/features/settings/website/SocialProfiles';
import AnnouncementSettings from '@/features/settings/website/AnnouncementSettings';
import type { AnnouncementConfig } from '@/features/settings/types';
import { canOpen, paths } from '@/lib/routes';
import { can } from '@/lib/permissions';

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

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader title="Website Settings">
        Maintenance mode, the Send Money widget, notices and social profiles for the public site.
      </PageHeader>
      <ErrorBox>{error}</ErrorBox>
      <ReadOnlyUnless canEdit={can(user, 'editSettings')} className="space-y-6">
        <SiteFeatures settings={settings} siteUrl={WEB_URL_FOR_BROWSER} />
        <AnnouncementSettings initial={announcements} />
        <BrandFeatures settings={settings} />
        <SocialProfiles settings={settings} />
      </ReadOnlyUnless>
    </div>
  );
}
