'use client';

import { SOCIAL_PLATFORMS, type SocialKey } from '@wdlc/shared/public-site/settings';
import type { Setting } from '@/features/settings/types';
import { settingText } from '@/features/settings/codec';
import { FeatureText } from '@/features/settings/controls';

const PROFILE_FIELDS: Record<SocialKey, { label: string; example: string }> = {
  'social.facebook': { label: 'Facebook', example: 'https://www.facebook.com/yourpage' },
  'social.linkedin': { label: 'LinkedIn', example: 'https://www.linkedin.com/company/yourcompany' },
  'social.instagram': { label: 'Instagram', example: 'https://www.instagram.com/yourhandle' },
  'social.tiktok': { label: 'TikTok', example: 'https://www.tiktok.com/@yourhandle' },
  'social.youtube': { label: 'YouTube', example: 'https://www.youtube.com/@yourchannel' },
  'social.x': { label: 'X (Twitter)', example: 'https://x.com/yourhandle' },
  'social.whatsapp': { label: 'WhatsApp channel', example: 'https://whatsapp.com/channel/…' },
};

/** Official social profiles - shown in the site footer and given to search engines. */
export default function SocialProfiles({ settings }: { settings: Setting[] }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h2 className="font-semibold text-gray-900 text-sm mb-1">Social profiles</h2>
      <p className="text-xs text-gray-500 mb-2">
        Paste the full link to each official profile. Filled-in profiles appear under &ldquo;Follow us&rdquo; in the site footer and are linked to the company in search results. Leave a field empty to hide it. Only https links on the platform&rsquo;s own website are shown.
      </p>
      <div className="divide-y divide-gray-100">
        {SOCIAL_PLATFORMS.map((p) => (
          <FeatureText
            key={p.key}
            settingKey={p.key}
            label={PROFILE_FIELDS[p.key].label}
            description={`For example ${PROFILE_FIELDS[p.key].example}`}
            maxLength={200}
            value={settingText(settings, p.key, '')}
          />
        ))}
      </div>
    </div>
  );
}
