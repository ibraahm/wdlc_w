import { SOCIAL_PLATFORMS } from '@wdlc/shared/public-site/settings';
import { getCmsSetting } from './cms';
import { getFeatures } from './site-features';

// Official social profiles, entered in admin (Settings → Website). Shown in the
// footer and listed as `sameAs` in the Organization schema so search engines
// tie the profiles to the brand. Only https links on the platform's own domain
// are used, so a typo can't send visitors somewhere else.
function validSocialUrl(raw: unknown, hosts: readonly string[]): string | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    const u = new URL(raw.trim());
    const host = u.hostname.replace(/^www\./, '');
    return u.protocol === 'https:' && hosts.some((h) => host === h || host.endsWith(`.${h}`)) ? u.toString() : null;
  } catch {
    return null;
  }
}

export async function getSocialLinks(): Promise<{ label: string; url: string }[]> {
  if (!(await getFeatures())['feature.socialLinks']) return [];
  const out: { label: string; url: string }[] = [];
  for (const p of SOCIAL_PLATFORMS) {
    const url = validSocialUrl(await getCmsSetting<unknown>(p.key, null), p.hosts);
    if (url) out.push({ label: p.label, url });
  }
  return out;
}
