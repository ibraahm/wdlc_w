import { load, requireSession } from '@/lib/page';
import { ErrorBox, PageHeader, AccessDenied } from '@/components/page';
import { apiGetSettings } from '@/features/settings/api';
import { APPLICATION_KEYS, DEFAULT_DRAFT_TIMEOUT_MINUTES } from '@wdlc/shared/public-site/settings';
import { SettingRow } from '@/features/settings/controls';
import SiteFeatures from '@/features/settings/website/SiteFeatures';
import BrandFeatures from '@/features/settings/website/BrandFeatures';
import SocialProfiles from '@/features/settings/website/SocialProfiles';
import { canOpen, paths } from '@/lib/routes';

export default async function WebsiteSettingsPage() {
  const { user } = await requireSession();
  if (!canOpen(user, paths.settings)) return <AccessDenied user={user} />;
  const { data, error } = await load(apiGetSettings);
  const settings = data ?? [];

  const draftTimeout = settings.find((s) => s.key === APPLICATION_KEYS.draftTimeoutMinutes) ?? {
    key: APPLICATION_KEYS.draftTimeoutMinutes,
    value: String(DEFAULT_DRAFT_TIMEOUT_MINUTES),
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader title="Website Settings">
        The Send Money widget, the agent application form, brand features and social profiles for the public site.
      </PageHeader>
      <ErrorBox>{error}</ErrorBox>
      <SiteFeatures settings={settings} />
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
