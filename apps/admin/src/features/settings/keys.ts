// The site-setting keys that have their own control somewhere in the console.
// Each control reads its key from here, and the advanced (raw) editor hides
// exactly these, so a key gains or loses a dedicated control in one place.

export const ANNOUNCEMENT_KEYS = { list: 'announcements', legacySingle: 'announcement' } as const;

export const MAINTENANCE_KEYS = {
  on: 'maintenanceMode',
  message: 'maintenance.message',
  until: 'maintenance.until',
  formsOpen: 'maintenance.formsOpen',
} as const;

export const SEND_MONEY_KEYS = {
  enabled: 'sendMoney.enabled',
  transferTime: 'sendMoney.transferTime',
  feeNote: 'sendMoney.feeNote',
} as const;

export const APPLICATION_KEYS = { draftTimeoutMinutes: 'application.draftTimeoutMinutes' } as const;

export const LETTERHEAD_KEYS = { logo: 'brand.logo', address: 'brand.address' } as const;

// Brand & trust switches and social profiles are whole families of keys.
const OWNED_PREFIXES = ['feature.', 'social.'];

// Bookkeeping rows, and cert.* which belongs to the training-certificate designer.
const INTERNAL_PREFIXES = ['__seed__:', 'cert.'];

// Keys the apps no longer read; hidden so nobody edits a dead value.
const RETIRED_KEYS = [
  'docusign.enabled',
  'siteName', 'legalName', 'tagline', 'nmlsId', 'description', 'siteTagline', 'nmls',
  'contactEmail', 'contactPhone', 'footerText',
];

const OWNED_KEYS = new Set<string>([
  ...[ANNOUNCEMENT_KEYS, MAINTENANCE_KEYS, SEND_MONEY_KEYS, APPLICATION_KEYS, LETTERHEAD_KEYS].flatMap((group) =>
    Object.values(group),
  ),
  ...RETIRED_KEYS,
]);

/** True for keys with no control of their own: the ones the raw editor lists. */
export function isAdvancedKey(key: string): boolean {
  return !OWNED_KEYS.has(key) && ![...OWNED_PREFIXES, ...INTERNAL_PREFIXES].some((p) => key.startsWith(p));
}
