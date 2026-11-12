import { load, requireSession } from '@/lib/page';
import { ErrorBox, PageHeader } from '@/components/page';
import { apiGetSettings } from '@/features/settings/api';
import { settingText } from '@/features/settings/codec';
import { APPLICATION_KEYS, LETTERHEAD_KEYS } from '@/features/settings/keys';
import { SettingRow } from '@/features/settings/SettingsManager';
import LetterheadSettings from '@/features/settings/LetterheadSettings';

const DEFAULT_DRAFT_TIMEOUT = '30';

export default async function ApplicationSettingsPage() {
  await requireSession();
  const { data, error } = await load(apiGetSettings);
  const settings = data ?? [];
  const draftTimeout = settings.find((s) => s.key === APPLICATION_KEYS.draftTimeoutMinutes) ?? {
    key: APPLICATION_KEYS.draftTimeoutMinutes,
    value: DEFAULT_DRAFT_TIMEOUT,
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader title="Application Settings">How agent applications are kept and printed.</PageHeader>
      <ErrorBox>{error}</ErrorBox>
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
    </div>
  );
}
