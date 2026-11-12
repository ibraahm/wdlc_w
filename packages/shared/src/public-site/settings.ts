// The site settings the admin console writes and the public site reads: the
// keys, the value each side assumes until one is saved, and how a stored value
// is decoded.

/** Backend path of the unauthenticated subset of settings (rows of { key, value }). */
export const PUBLIC_SETTINGS_PATH = '/cms/settings/public';

// The backend keeps each value as JSON text. Some rows written by old seeds
// hold raw text instead, and some older admin saves were JSON-encoded twice.
function decode(raw: string, passes: number): unknown {
  let value: unknown = raw;
  for (let i = 0; i < passes && typeof value === 'string'; i++) {
    try { value = JSON.parse(value); } catch { break; }
  }
  return value;
}

/** The value exactly as stored: what the console edits, so a double-encoded value stays visible as one. */
export const decodeStoredSetting = (raw: string) => decode(raw, 1);
/** The value as the public site uses it: a double-encoded one is unwrapped. */
export const decodeSettingUnwrapped = (raw: string) => decode(raw, 2);

export const ANNOUNCEMENT_KEYS = { list: 'announcements', legacySingle: 'announcement' } as const;
export const MAX_ANNOUNCEMENTS = 3;

export const MAINTENANCE_KEYS = {
  on: 'maintenanceMode',
  message: 'maintenance.message',
  until: 'maintenance.until',
  formsOpen: 'maintenance.formsOpen',
} as const;

export const MAINTENANCE_DEFAULT_MESSAGE =
  'Our website is being updated and will be back shortly. Our agent locations are open as usual.';
export const MAINTENANCE_MESSAGE_MAX = 280;

export const SEND_MONEY_KEYS = {
  enabled: 'sendMoney.enabled',
  transferTime: 'sendMoney.transferTime',
  feeNote: 'sendMoney.feeNote',
} as const;

export const SEND_MONEY_DEFAULTS = {
  transferTime: 'Typically within minutes',
  feeNote: 'Confirmed at your agent',
} as const;

export const SEND_MONEY_MAX_LENGTH = { transferTime: 60, feeNote: 80 } as const;

export const APPLICATION_KEYS = { draftTimeoutMinutes: 'application.draftTimeoutMinutes' } as const;
export const DEFAULT_DRAFT_TIMEOUT_MINUTES = 30;

/** Brand & trust switches, each with the state it has until a switch is saved. */
export const FEATURE_DEFAULTS = {
  'feature.proofBar': true,
  'feature.recipientNeeds': true,
  'feature.requirementFaqs': true,
  'feature.trustPage': true,
  'feature.socialLinks': true,
} as const;

export type FeatureKey = keyof typeof FEATURE_DEFAULTS;
export const FEATURE_KEY_PREFIX = 'feature.';

/** Official social profiles; `hosts` are the only domains a saved link may point to. */
export const SOCIAL_PLATFORMS = [
  { key: 'social.facebook', label: 'Facebook', hosts: ['facebook.com'] },
  { key: 'social.linkedin', label: 'LinkedIn', hosts: ['linkedin.com'] },
  { key: 'social.instagram', label: 'Instagram', hosts: ['instagram.com'] },
  { key: 'social.tiktok', label: 'TikTok', hosts: ['tiktok.com'] },
  { key: 'social.youtube', label: 'YouTube', hosts: ['youtube.com'] },
  { key: 'social.x', label: 'X', hosts: ['x.com', 'twitter.com'] },
  { key: 'social.whatsapp', label: 'WhatsApp', hosts: ['whatsapp.com', 'wa.me'] },
] as const;

export type SocialKey = (typeof SOCIAL_PLATFORMS)[number]['key'];
export const SOCIAL_KEY_PREFIX = 'social.';
