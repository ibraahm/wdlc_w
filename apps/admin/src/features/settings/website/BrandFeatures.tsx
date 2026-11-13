'use client';

import { FEATURE_DEFAULTS, type FeatureKey } from '@wdlc/shared/public-site/settings';
import type { Setting } from '@/features/settings/types';
import { settingFlag } from '@/features/settings/codec';
import { FeatureToggle } from '@/features/settings/controls';

const BRAND_FEATURES: Record<FeatureKey, { label: string; description: string }> = {
  'feature.proofBar': {
    label: 'Proof bar',
    description: 'The strip of company facts (licensed money transmitter, NMLS number, licensed jurisdictions, brand line, Verify on NMLS) on the Send Money, country, region, About, Find an Agent, Become an Agent, and Trust & Safety pages.',
  },
  'feature.recipientNeeds': {
    label: '“What your recipient needs” on country pages',
    description: 'What the recipient should have ready for each payout method (photo ID and reference number, a mobile money account in their name, matching bank details). Check it matches your payout partners before turning it on.',
  },
  'feature.requirementFaqs': {
    label: 'Sender and recipient requirement FAQs',
    description: 'Two questions on each country page: “What do I need to send money?” (photo ID) and “What does my recipient need to collect the money?”. Check it matches your ID policy.',
  },
  'feature.trustPage': {
    label: 'Trust & Safety page (/trust)',
    description: 'The hub linking licenses, compliance, fraud, complaints and privacy. Off hides the page and its menu links.',
  },
  'feature.socialLinks': {
    label: 'Social profile links',
    description: '“Follow us” links in the footer and for search engines, from the Social profiles section below.',
  },
};

/** On/off switches for the brand & trust features added to the public site. */
export default function BrandFeatures({ settings }: { settings: Setting[] }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h2 className="font-semibold text-gray-900 text-sm mb-1">Brand &amp; trust features</h2>
      <p className="text-xs text-gray-500 mb-2">Turn each part on or off. Changes take effect within a minute.</p>
      <div className="divide-y divide-gray-100">
        {(Object.keys(FEATURE_DEFAULTS) as FeatureKey[]).map((key) => (
          <FeatureToggle
            key={key}
            settingKey={key}
            label={BRAND_FEATURES[key].label}
            description={BRAND_FEATURES[key].description}
            value={settingFlag(settings, key, FEATURE_DEFAULTS[key])}
          />
        ))}
      </div>
    </div>
  );
}
