// The site settings the admin console writes and the public site reads: the
// keys, and the value each side assumes until one is saved.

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
