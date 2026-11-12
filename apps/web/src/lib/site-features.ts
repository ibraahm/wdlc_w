import { routes } from '@/lib/routes';
import { getCmsPublicSettings } from './cms';
import { settingFlag } from './settings';

// On/off switches for the brand & trust features, set in admin (Settings →
// Website → Brand & trust features). Defaults apply until a switch is saved.
export const FEATURE_DEFAULTS = {
  'feature.proofBar': true, // proof bar on interior key pages
  'feature.recipientNeeds': true, // "What your recipient needs" on country pages
  'feature.requirementFaqs': true, // sender / recipient requirement FAQs on country pages
  'feature.trustPage': true, // the Trust & Safety page (see lib/routes.ts)
  'feature.socialLinks': true, // "Follow us" in the footer + sameAs
} as const;

export type FeatureKey = keyof typeof FEATURE_DEFAULTS;
export type Features = Record<FeatureKey, boolean>;

export async function getFeatures(): Promise<Features> {
  const settings = await getCmsPublicSettings();
  const out = { ...FEATURE_DEFAULTS } as Features;
  for (const key of Object.keys(FEATURE_DEFAULTS) as FeatureKey[]) out[key] = settingFlag(settings[key], FEATURE_DEFAULTS[key]);
  return out;
}
