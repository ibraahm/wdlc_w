import { getCmsSetting } from './cms';
import { getFeatures } from './site-features';

// Official social profiles, entered in admin (Settings → Website). Shown in the
// footer and listed as `sameAs` in the Organization schema so search engines
// tie the profiles to the brand. Only https links on the platform's own domain
// are used, so a typo can't send visitors somewhere else.
export const SOCIAL_PLATFORMS = [
  { key: 'social.facebook', label: 'Facebook', hosts: ['facebook.com'] },
  { key: 'social.linkedin', label: 'LinkedIn', hosts: ['linkedin.com'] },
  { key: 'social.instagram', label: 'Instagram', hosts: ['instagram.com'] },
  { key: 'social.tiktok', label: 'TikTok', hosts: ['tiktok.com'] },
  { key: 'social.youtube', label: 'YouTube', hosts: ['youtube.com'] },
  { key: 'social.x', label: 'X', hosts: ['x.com', 'twitter.com'] },
  { key: 'social.whatsapp', label: 'WhatsApp', hosts: ['whatsapp.com', 'wa.me'] },
] as const;

export function validSocialUrl(raw: unknown, hosts: readonly string[]): string | null {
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
