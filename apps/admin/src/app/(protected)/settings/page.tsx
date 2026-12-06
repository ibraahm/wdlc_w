import { load, requireSession } from '@/lib/page';
import { PageHeader } from '@/components/page';
import { Alert } from '@/components/ui/Alert';
import AccessDenied from '@/components/AccessDenied';
import { apiGetSettings } from '@/features/settings/api';
import { APPLICATION_KEYS, DEFAULT_DRAFT_TIMEOUT_MINUTES } from '@wdlc/shared/public-site/settings';
import { SettingRow } from '@/features/settings/controls';
import { Card } from '@/components/ui/Card';
import SiteFeatures from '@/features/settings/website/SiteFeatures';
import BrandFeatures from '@/features/settings/website/BrandFeatures';
import SocialProfiles from '@/features/settings/website/SocialProfiles';
import AnnouncementSettings from '@/features/settings/website/AnnouncementSettings';
import MaintenanceSettings from '@/features/settings/website/MaintenanceSettings';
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
    <div className="max-w-3xl space-y-6">
      <PageHeader title="Website Settings" description="The Send Money widget, the agent application form, site notices, brand features, social profiles and maintenance mode for the public site." />
      <Alert tone="danger">{error}</Alert>
      <SiteFeatures settings={settings} />
      <Card title="Agent application form">
        <SettingRow
          setting={draftTimeout}
          label="Application draft timeout (minutes)"
          description="How long an unfinished agent application is kept before it expires."
        />
      </Card>
      <AnnouncementSettings settings={settings} />
      <BrandFeatures settings={settings} />
      <SocialProfiles settings={settings} />
      <MaintenanceSettings settings={settings} />
    </div>
  );
}
