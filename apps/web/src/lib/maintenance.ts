// Maintenance mode with a team unlock. When the admin `maintenanceMode` setting
// is on, the middleware serves a 503 notice in place of the site, except for
// the forms below (unless the admin closes them too). Anyone holding
// MAINTENANCE_PASSWORD (set in the web app's env) can unlock the full site in
// their browser via the notice's form, which sets a signed cookie. Changing the
// password signs everyone out.

export const BYPASS_COOKIE = 'wdl_maint';
export const BYPASS_DAYS = 7;
// Readable (non-httpOnly) marker set while a team member browses the site in
// maintenance mode, so the page can show a "maintenance is on" reminder.
export const VIEWING_COOKIE = 'wdl_maint_view';

// Pages that stay up during maintenance so the public can still apply,
// contact us, and report a problem (plus the legal pages those forms link to).
export const OPEN_DURING_MAINTENANCE = [
  '/us/agents/become-an-agent',
  '/us/agents/teller-application',
  '/us/support/contact',
  '/us/compliance/report',
  '/us/forms/',
  '/us/privacy',
  '/us/terms',
  '/us/legal/',
];

export const DEFAULT_MESSAGE = 'Our website is being updated and will be back shortly. Our agent locations are open as usual.';
export const MESSAGE_MAX = 280;

/** Admin settings that shape the maintenance page. */
export type MaintenanceConfig = {
  on: boolean;
  message: string;
  /** Expected return time (ISO), or null when not given. */
  until: string | null;
  formsOpen: boolean;
};

export const isOpenPath = (path: string) =>
  OPEN_DURING_MAINTENANCE.some((p) => (p.endsWith('/') ? path.startsWith(p) : path === p || path.startsWith(`${p}/`)));

// Settings are JSON, sometimes double-encoded by older saves.
function decode(raw: string | undefined): unknown {
  let v: unknown = raw;
  for (let i = 0; i < 2 && typeof v === 'string'; i++) {
    try { v = JSON.parse(v); } catch { break; }
  }
  return v;
}

export function readConfig(rows: { key: string; value: string }[]): MaintenanceConfig {
  const get = (key: string) => decode(rows.find((r) => r.key === key)?.value);
  const message = get('maintenance.message');
  const until = get('maintenance.until');
  const formsOpen = get('maintenance.formsOpen');
  return {
    on: get('maintenanceMode') === true || get('maintenanceMode') === 'true',
    message: typeof message === 'string' && message.trim() ? message.trim().slice(0, MESSAGE_MAX) : DEFAULT_MESSAGE,
    until: typeof until === 'string' && until && !Number.isNaN(Date.parse(until)) ? until : null,
    formsOpen: formsOpen !== false && formsOpen !== 'false',
  };
}

// Cached briefly so the middleware doesn't fetch settings on every request.
const API = process.env.API_URL || 'http://localhost:4000/api';
const TTL_MS = 15_000;
let cached: { cfg: MaintenanceConfig; at: number } | null = null;

export async function loadConfig(fresh = false): Promise<MaintenanceConfig> {
  if (!fresh && cached && Date.now() - cached.at < TTL_MS) return cached.cfg;
  try {
    const res = await fetch(`${API}/cms/settings/public`, { cache: 'no-store', signal: AbortSignal.timeout(1500) });
    if (!res.ok) throw new Error(String(res.status));
    cached = { cfg: readConfig((await res.json()) as { key: string; value: string }[]), at: Date.now() };
  } catch {
    // API unreachable: keep the last known state (or stay open).
    cached = { cfg: cached?.cfg ?? readConfig([]), at: Date.now() };
  }
  return cached.cfg;
}

/** Seconds until the expected return time, for Retry-After (30 min default). */
export function retryAfter(cfg: MaintenanceConfig): number {
  const ms = cfg.until ? Date.parse(cfg.until) - Date.now() : 0;
  return ms > 60_000 ? Math.ceil(ms / 1000) : 1800;
}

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

// "3:00 PM ET on Tuesday, October 20" - in the company's time zone. Omitted
// once the time has passed, so a stale value never shows.
function returnLine(until: string | null): string {
  if (!until) return '';
  const t = new Date(until);
  if (t.getTime() <= Date.now()) return '';
  const tz = 'America/New_York';
  const time = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit' }).format(t);
  const day = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'long', month: 'long', day: 'numeric' }).format(t);
  const today = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'long', month: 'long', day: 'numeric' }).format(new Date());
  return `<p class="back">Expected back by <strong>${esc(time)} ET${day === today ? ' today' : ` on ${esc(day)}`}</strong>.</p>`;
}

/** Self-contained maintenance page (no app chrome, works mid-deploy). */
export function maintenanceHtml(opts: {
  email: string;
  phone: string;
  canUnlock: boolean;
  error?: boolean;
  next: string;
  config: Pick<MaintenanceConfig, 'message' | 'until' | 'formsOpen'>;
  preview?: boolean;
}): string {
  const unlock = opts.canUnlock && !opts.preview
    ? `<details${opts.error ? ' open' : ''}><summary>Team access</summary>
<form method="post" action="/api/maintenance">
<input type="hidden" name="next" value="${esc(opts.next)}">
<input type="password" name="password" placeholder="Password" autocomplete="current-password" required aria-label="Team password">
<button type="submit">Unlock</button>
${opts.error ? '<p class="err">Incorrect password.</p>' : ''}
</form></details>`
    : '';
  const links = opts.config.formsOpen
    ? '<p class="links"><a href="/us/agents/become-an-agent">Become an agent</a><a href="/us/support/contact">Contact us</a><a href="/us/compliance/report">Report a problem</a></p>'
    : '';
  const preview = opts.preview
    ? '<div class="pv">Preview - this is what visitors see while maintenance mode is on.</div>'
    : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Down for maintenance | World Direct Link</title>
<style>
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:2rem 16px;box-sizing:border-box;text-align:center;background:#0B1F3A;color:#e2e8f0;font:16px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:560px}.k{font-size:.8rem;letter-spacing:.15em;text-transform:uppercase;color:#C9A84C;margin:0 0 1rem}
h1{font-size:2rem;font-weight:600;margin:0 0 1rem;color:#fff}p{color:#cbd5e1}a{color:#C9A84C}
.msg{white-space:pre-line}.back{color:#fff}.back strong{color:#C9A84C;font-weight:600}
.links{margin-top:1.5rem;font-size:.95rem}.links a{display:inline-block;margin:.25rem .6rem}
.help{margin-top:2rem;font-size:.9rem;color:#94a3b8}
details{margin-top:3rem;font-size:.85rem;color:#64748b}summary{cursor:pointer}
form{margin-top:.75rem;display:flex;gap:.5rem;justify-content:center;flex-wrap:wrap}
input{padding:.55rem .75rem;border-radius:6px;border:1px solid #334155;background:#0f172a;color:#fff;min-width:0}
button{padding:.55rem 1rem;border-radius:6px;border:0;background:#C9A84C;color:#0B1F3A;font-weight:600;cursor:pointer}
.err{width:100%;color:#fca5a5;margin:.25rem 0 0}
.pv{position:fixed;top:0;left:0;right:0;padding:.5rem 16px;background:#C9A84C;color:#0B1F3A;font-size:.85rem;font-weight:600}
</style></head><body>${preview}<main>
<p class="k">World Direct Link</p>
<h1>We&rsquo;ll be right back</h1>
<p class="msg">${esc(opts.config.message)}</p>
${returnLine(opts.config.until)}
${links}
<p class="help">Need help now? Email <a href="mailto:${esc(opts.email)}">${esc(opts.email)}</a> or call <a href="tel:${esc(opts.phone)}">${esc(opts.phone)}</a>.</p>
${unlock}
</main></body></html>`;
}
