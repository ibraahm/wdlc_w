// Maintenance mode with a team unlock. When the admin `maintenanceMode` setting
// is on, the middleware serves a 503 notice in place of the site, except for
// the forms below. Anyone holding MAINTENANCE_PASSWORD (set in the web app's
// env) can unlock the full site in their browser via the notice's form, which
// sets a signed cookie. Changing the password signs everyone out.

export const BYPASS_COOKIE = 'wdl_maint';
export const BYPASS_DAYS = 7;

// Pages that stay up during maintenance so the public can still apply,
// contact us, and report a problem (plus the legal pages those forms link to).
export const OPEN_DURING_MAINTENANCE = [
  '/agents/become-an-agent',
  '/agents/teller-application',
  '/support/contact',
  '/compliance/report',
  '/forms/',
  '/privacy',
  '/terms',
  '/legal/',
];

export function maintenancePassword(): string | null {
  const p = process.env.MAINTENANCE_PASSWORD;
  return p && p.length >= 8 ? p : null;
}

async function hmac(secret: string, msg: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(msg));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Cookie value for a bypass that expires at `exp` (ms since epoch). */
export async function bypassToken(password: string, exp: number): Promise<string> {
  return `${exp}.${await hmac(password, `maintenance-bypass:${exp}`)}`;
}

export async function isValidBypass(value: string | undefined, password: string | null): Promise<boolean> {
  if (!value || !password) return false;
  const exp = Number(value.split('.')[0]);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;
  const expected = await bypassToken(password, exp);
  if (expected.length !== value.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ value.charCodeAt(i);
  return diff === 0;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Self-contained maintenance page (no app chrome, works mid-deploy). */
export function maintenanceHtml(opts: { email: string; phone: string; canUnlock: boolean; error?: boolean; next: string }): string {
  const unlock = opts.canUnlock
    ? `<details${opts.error ? ' open' : ''}><summary>Team access</summary>
<form method="post" action="/api/maintenance">
<input type="hidden" name="next" value="${esc(opts.next)}">
<input type="password" name="password" placeholder="Password" autocomplete="current-password" required aria-label="Team password">
<button type="submit">Unlock</button>
${opts.error ? '<p class="err">Incorrect password.</p>' : ''}
</form></details>`
    : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Down for maintenance | World Direct Link</title>
<style>
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:2rem 16px;box-sizing:border-box;text-align:center;background:#0B1F3A;color:#e2e8f0;font:16px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:560px}.k{font-size:.8rem;letter-spacing:.15em;text-transform:uppercase;color:#C9A84C;margin:0 0 1rem}
h1{font-size:2rem;font-weight:600;margin:0 0 1rem;color:#fff}p{color:#cbd5e1}a{color:#C9A84C}
.links{margin-top:1.5rem;font-size:.95rem}.links a{display:inline-block;margin:.25rem .6rem}
.help{margin-top:2rem;font-size:.9rem;color:#94a3b8}
details{margin-top:3rem;font-size:.85rem;color:#64748b}summary{cursor:pointer}
form{margin-top:.75rem;display:flex;gap:.5rem;justify-content:center;flex-wrap:wrap}
input{padding:.55rem .75rem;border-radius:6px;border:1px solid #334155;background:#0f172a;color:#fff;min-width:0}
button{padding:.55rem 1rem;border-radius:6px;border:0;background:#C9A84C;color:#0B1F3A;font-weight:600;cursor:pointer}
.err{width:100%;color:#fca5a5;margin:.25rem 0 0}
</style></head><body><main>
<p class="k">World Direct Link</p>
<h1>We&rsquo;ll be right back</h1>
<p>Our website is undergoing scheduled maintenance and will return shortly. Our agent locations are open as usual.</p>
<p class="links"><a href="/agents/become-an-agent">Become an agent</a><a href="/support/contact">Contact us</a><a href="/compliance/report">Report a problem</a></p>
<p class="help">Need help now? Email <a href="mailto:${esc(opts.email)}">${esc(opts.email)}</a> or call <a href="tel:${esc(opts.phone)}">${esc(opts.phone)}</a>.</p>
${unlock}
</main></body></html>`;
}
