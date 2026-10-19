import { getCmsPublicSettings } from './cms';

// On/off switches for the brand & trust features, set in admin (Settings →
// Website → Brand & trust features). Defaults apply until a switch is saved.
export const FEATURE_DEFAULTS = {
  'feature.proofBar': true, // proof bar on interior key pages
  'feature.proofBarHome': false, // ... and on the home page (the hero already shows these facts)
  'feature.recipientNeeds': true, // "What your recipient needs" on country pages
  'feature.requirementFaqs': true, // sender / recipient requirement FAQs on country pages
  'feature.trustPage': true, // /trust
  'feature.pressKit': true, // /press-kit
  'feature.pressKitFormerName': true, // former company name in the press kit fact sheet
  'feature.socialLinks': true, // "Follow us" in the footer + sameAs
  'feature.remittanceFacts': true, // "Did you know?" facts on the home page
} as const;

export type FeatureKey = keyof typeof FEATURE_DEFAULTS;
export type Features = Record<FeatureKey, boolean>;

export async function getFeatures(): Promise<Features> {
  let settings: Record<string, unknown> = {};
  try { settings = await getCmsPublicSettings(); } catch { /* defaults */ }
  const out = { ...FEATURE_DEFAULTS } as Features;
  for (const key of Object.keys(FEATURE_DEFAULTS) as FeatureKey[]) {
    const v = settings[key];
    if (v === true || v === 'true') out[key] = true;
    else if (v === false || v === 'false') out[key] = false;
  }
  return out;
}

/** Pages turned off in admin - their menu links are hidden too. */
export function hiddenHrefs(f: Features): Set<string> {
  const hidden = new Set<string>();
  if (!f['feature.trustPage']) hidden.add('/trust');
  if (!f['feature.pressKit']) hidden.add('/press-kit');
  return hidden;
}
