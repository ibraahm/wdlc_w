// Which site-setting keys have their own control somewhere in the console.
// The advanced (raw) editor hides exactly these, so a key gains or loses a
// dedicated control in one place. Keys the public site reads are defined in
// @wdlc/shared/public-site/settings.
import {
  ANNOUNCEMENT_KEYS,
  APPLICATION_KEYS,
  FEATURE_KEY_PREFIX,
  MAINTENANCE_KEYS,
  SEND_MONEY_KEYS,
  SOCIAL_KEY_PREFIX,
} from '@wdlc/shared/public-site/settings';
import { LETTERHEAD_KEYS } from '../applications/keys';

// Brand & trust switches and social profiles are whole families of keys.
const OWNED_PREFIXES = [FEATURE_KEY_PREFIX, SOCIAL_KEY_PREFIX];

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
