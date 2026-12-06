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

// ── Announcements ─────────────────────────────────────────────────────────────
// Up to MAX_ANNOUNCEMENTS notices, stored as one JSON array under the `list`
// key. `legacySingle` is an older single-object row, still read so a site that
// has one keeps showing it.

export const ANNOUNCEMENT_KEYS = { list: 'announcements', legacySingle: 'announcement' } as const;
export const MAX_ANNOUNCEMENTS = 3;

export const ANNOUNCEMENT_PLACEMENTS = ['bar', 'popup', 'both'] as const;
export const ANNOUNCEMENT_VARIANTS = ['info', 'warning', 'alert'] as const;

export type AnnouncementPlacement = (typeof ANNOUNCEMENT_PLACEMENTS)[number];
export type AnnouncementVariant = (typeof ANNOUNCEMENT_VARIANTS)[number];

export type Announcement = {
  enabled: boolean;
  /** Where it shows: a thin bar above the header, a centered dialog, or both. */
  placement: AnnouncementPlacement;
  variant: AnnouncementVariant;
  title: string;
  message: string;
  imageUrl: string;
  link: string;
  linkLabel: string;
};

export const ANNOUNCEMENT_MAX_LENGTH = { title: 80, message: 240, linkLabel: 40, url: 500 } as const;

export const ANNOUNCEMENT_BLANK: Announcement = {
  enabled: false,
  placement: 'bar',
  variant: 'info',
  title: '',
  message: '',
  imageUrl: '',
  link: '',
  linkLabel: '',
};

const oneOf = <T extends string>(allowed: readonly T[], value: unknown, fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback;

const text = (value: unknown, max: number): string =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';

/**
 * A saved link, or '' when it is not one we will render. Only absolute http(s),
 * mailto and tel links and site-relative paths pass, so a stored value can
 * never become a `javascript:` or `data:` URL in an href or an img src.
 */
export function safeAnnouncementUrl(value: unknown, { httpOnly = false } = {}): string {
  const raw = text(value, ANNOUNCEMENT_MAX_LENGTH.url);
  if (!raw) return '';
  if (raw.startsWith('/') && !raw.startsWith('//')) return httpOnly ? '' : raw;
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(raw)?.[1]?.toLowerCase();
  if (scheme === 'http' || scheme === 'https') return raw;
  if (!httpOnly && (scheme === 'mailto' || scheme === 'tel')) return raw;
  return '';
}

function readAnnouncement(value: unknown): Announcement {
  const raw = (value ?? {}) as Record<string, unknown>;
  return {
    enabled: settingFlag(raw.enabled, false),
    placement: oneOf(ANNOUNCEMENT_PLACEMENTS, raw.placement, 'bar'),
    variant: oneOf(ANNOUNCEMENT_VARIANTS, raw.variant, 'info'),
    title: text(raw.title, ANNOUNCEMENT_MAX_LENGTH.title),
    message: text(raw.message, ANNOUNCEMENT_MAX_LENGTH.message),
    // An image is drawn, so it must be a real http(s) source, not a path we
    // would hand to the browser unchecked.
    imageUrl: safeAnnouncementUrl(raw.imageUrl, { httpOnly: true }),
    link: safeAnnouncementUrl(raw.link),
    linkLabel: text(raw.linkLabel, ANNOUNCEMENT_MAX_LENGTH.linkLabel),
  };
}

/**
 * Normalizes whatever is stored into at most MAX_ANNOUNCEMENTS notices. Both
 * the console editor and the public site read through this, so neither can
 * disagree with the other about a saved value.
 */
export function readAnnouncements(list: unknown, legacySingle?: unknown): Announcement[] {
  const rows = Array.isArray(list) ? list : legacySingle ? [legacySingle] : [];
  return rows.slice(0, MAX_ANNOUNCEMENTS).map(readAnnouncement);
}

/** Whether a notice should render in the given slot: enabled, and with words to show. */
export function announcementShows(a: Announcement, where: 'bar' | 'popup'): boolean {
  if (!a.enabled || !a.message) return false;
  return a.placement === where || a.placement === 'both';
}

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
