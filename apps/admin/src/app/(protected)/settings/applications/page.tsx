import { load, requireSession } from '@/lib/page';
import { ErrorBox, PageHeader, AccessDenied, ReadOnlyUnless } from '@/components/page';
import { apiGetSettings } from '@/features/settings/api';
import { settingText } from '@/features/settings/codec';
import { APPLICATION_KEYS, DEFAULT_DRAFT_TIMEOUT_MINUTES } from '@wdlc/shared/public-site/settings';
import { LETTERHEAD_KEYS } from '@/features/settings/applications/keys';
import { SettingRow } from '@/features/settings/controls';
import LetterheadSettings from '@/features/settings/applications/LetterheadSettings';
import { canOpen, paths } from '@/lib/routes';
import { can } from '@/lib/permissions';

export default async function ApplicationSettingsPage() {
  const { user } = await requireSession();
  if (!canOpen(user, paths.applicationSettings)) return <AccessDenied user={user} />;
  const { data, error } = await load(apiGetSettings);
  const settings = data ?? [];
  const draftTimeout = settings.find((s) => s.key === APPLICATION_KEYS.draftTimeoutMinutes) ?? {
    key: APPLICATION_KEYS.draftTimeoutMinutes,
    value: String(DEFAULT_DRAFT_TIMEOUT_MINUTES),
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader title="Application Settings">How agent applications are kept and printed.</PageHeader>
      <ErrorBox>{error}</ErrorBox>
      <ReadOnlyUnless canEdit={can(user, 'editSettings')} className="space-y-6">
        <div className="bg-white rounded-xl border border-gray-200 px-6 py-2">
          <SettingRow
            setting={draftTimeout}
            label="Application draft timeout (minutes)"
            description="How long an unfinished agent application is kept before it expires."
          />
        </div>
        <LetterheadSettings
          logo={settingText(settings, LETTERHEAD_KEYS.logo) || null}
          address={settingText(settings, LETTERHEAD_KEYS.address)}
        />
      </ReadOnlyUnless>
    </div>
  );
}
