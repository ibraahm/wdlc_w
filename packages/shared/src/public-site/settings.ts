// The site settings the admin console writes and the public site reads: the
// keys, the value each side assumes until one is saved, and how a stored value
// is decoded.

/** Backend path of the unauthenticated subset of settings (rows of { key, value }). */
export const PUBLIC_SETTINGS_PATH = '/cms/settings/public';

/**
 * Decodes a stored setting. The backend keeps each value as JSON text; rows
 * written by old seeds hold raw text instead (returned as it is), and some
 * older admin saves were JSON-encoded twice (unwrapped).
 */
export function decodeSetting(raw: string): unknown {
  let value: unknown = raw;
  for (let pass = 0; pass < 2 && typeof value === 'string'; pass++) {
    try { value = JSON.parse(value); } catch { break; }
  }
  return value;
}

/**
 * An on/off setting from its decoded value. Stored as a boolean, or as the
 * text "true"/"false" by the raw editor; anything else, including a missing
 * row, reads as the setting's default.
 */
export function settingFlag(value: unknown, defaultValue: boolean): boolean {
  const text = typeof value === 'string' ? value.trim().toLowerCase() : value;
  if (text === true || text === 'true') return true;
  if (text === false || text === 'false') return false;
  return defaultValue;
}

export const ANNOUNCEMENT_KEYS = { list: 'announcements', legacySingle: 'announcement' } as const;
export const MAX_ANNOUNCEMENTS = 3;

export const MAINTENANCE_KEYS = {
  on: 'maintenanceMode',
  message: 'maintenance.message',
  until: 'maintenance.until',
  formsOpen: 'maintenance.formsOpen',
} as const;

/** Until a switch is saved the site is open, and its forms stay open during maintenance. */
export const MAINTENANCE_DEFAULTS = { on: false, formsOpen: true } as const;

export const MAINTENANCE_DEFAULT_MESSAGE =
  'Our website is being updated and will be back shortly. Our agent locations are open as usual.';
export const MAINTENANCE_MESSAGE_MAX = 280;

export const SEND_MONEY_KEYS = {
  enabled: 'sendMoney.enabled',
  transferTime: 'sendMoney.transferTime',
  feeNote: 'sendMoney.feeNote',
} as const;

export const SEND_MONEY_DEFAULTS = {
  enabled: true,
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
