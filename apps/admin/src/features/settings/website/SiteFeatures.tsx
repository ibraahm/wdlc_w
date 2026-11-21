'use client';

import { SEND_MONEY_DEFAULTS, SEND_MONEY_KEYS, SEND_MONEY_MAX_LENGTH } from '@wdlc/shared/public-site/settings';
import type { Setting } from '@/features/settings/types';
import { settingFlag, settingText } from '@/features/settings/codec';
import { FeatureText, FeatureToggle } from '@/features/settings/controls';

/** The Send Money widget: its switch and its copy. */
export default function SiteFeatures({ settings }: { settings: Setting[] }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h2 className="font-semibold text-gray-900 text-sm mb-1">Public website</h2>
      <p className="text-xs text-gray-500 mb-2">Changes take effect within a minute.</p>
      <div className="divide-y divide-gray-100">
        <FeatureToggle
          settingKey={SEND_MONEY_KEYS.enabled}
          label="Send Money widget & corridor pages"
          description="The transfer widget on the homepage and the /send-money country pages. Off hides the widget and returns the corridor pages to Not Found."
          value={settingFlag(settings, SEND_MONEY_KEYS.enabled, SEND_MONEY_DEFAULTS.enabled)}
        />
        <FeatureText
          settingKey={SEND_MONEY_KEYS.transferTime}
          label="Widget - transfer time"
          maxLength={SEND_MONEY_MAX_LENGTH.transferTime}
          description="Shown in the widget's summary line (e.g. “Typically within minutes”). Keep it a general service description - no percentages or guarantees."
          value={settingText(settings, SEND_MONEY_KEYS.transferTime, SEND_MONEY_DEFAULTS.transferTime)}
        />
        <FeatureText
          settingKey={SEND_MONEY_KEYS.feeNote}
          label="Widget - fee line"
          description="Completes “Rate and fees: …” in the widget's summary line. No dollar figure - a note like “Confirmed at your agent” (the real rate/fee is disclosed at the agent)."
          maxLength={SEND_MONEY_MAX_LENGTH.feeNote}
          value={settingText(settings, SEND_MONEY_KEYS.feeNote, SEND_MONEY_DEFAULTS.feeNote)}
        />
      </div>
    </div>
  );
}
