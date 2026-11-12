import { FEATURE_DEFAULTS, type FeatureKey } from '@wdlc/shared/public-site/settings';
import { getCmsPublicSettings } from './cms';
import { settingFlag } from './settings';

type Features = Record<FeatureKey, boolean>;

/** The brand & trust switches set in admin (Settings → Website → Brand & trust features). */
export async function getFeatures(): Promise<Features> {
  const settings = await getCmsPublicSettings();
  const out = { ...FEATURE_DEFAULTS } as Features;
  for (const key of Object.keys(FEATURE_DEFAULTS) as FeatureKey[]) out[key] = settingFlag(settings[key], FEATURE_DEFAULTS[key]);
  return out;
}
