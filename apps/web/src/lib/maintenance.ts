// Maintenance mode with a team unlock. When the admin `maintenanceMode` setting
// is on, the middleware serves a 503 notice in place of the site, except for
// the forms below (unless the admin closes them too). Anyone holding
// MAINTENANCE_PASSWORD (set in the web app's env) can unlock the full site in
// their browser via the notice's form, which sets a signed cookie. Changing the
// password signs everyone out.

import {
  MAINTENANCE_DEFAULT_MESSAGE,
  MAINTENANCE_DEFAULTS,
  MAINTENANCE_KEYS,
  MAINTENANCE_MESSAGE_MAX,
  PUBLIC_SETTINGS_PATH,
  settingFlag,
} from '@wdlc/shared/public-site/settings';
import { MAINTENANCE_ENDPOINT } from '@wdlc/shared/public-site/maintenance';
import { backendUrl, logBackendFailure } from './backend';
import { MAINTENANCE_PASSWORD } from './env';
import { routes } from './routes';
import { decodeSettings, type SettingRow } from './settings';

/** Admin settings that shape the maintenance page. */
export type MaintenanceConfig = {
  on: boolean;
  message: string;
  /** Expected return time (ISO), or null when not given. */
  until: string | null;
  formsOpen: boolean;
};

function readConfig(rows: SettingRow[]): MaintenanceConfig {
  const settings = decodeSettings(rows);
  const message = settings[MAINTENANCE_KEYS.message];
  const until = settings[MAINTENANCE_KEYS.until];
  return {
    on: settingFlag(settings[MAINTENANCE_KEYS.on], MAINTENANCE_DEFAULTS.on),
    message:
      typeof message === 'string' && message.trim()
        ? message.trim().slice(0, MAINTENANCE_MESSAGE_MAX)
        : MAINTENANCE_DEFAULT_MESSAGE,
    until: typeof until === 'string' && until && !Number.isNaN(Date.parse(until)) ? until : null,
    formsOpen: settingFlag(settings[MAINTENANCE_KEYS.formsOpen], MAINTENANCE_DEFAULTS.formsOpen),
  };
}

// The gate runs in the edge middleware on every page request, where Next's
// data cache (lib/backend fetchJson) is not available and a slow backend must
// not hold pages up. So it keeps its own short in-memory cache, a hard timeout,
// and on failure the last known state.
const TTL_MS = 15_000;
let cached: { cfg: MaintenanceConfig; at: number } | null = null;

export async function loadConfig(fresh = false): Promise<MaintenanceConfig> {
  if (!fresh && cached && Date.now() - cached.at < TTL_MS) return cached.cfg;
  try {
    const res = await fetch(backendUrl(PUBLIC_SETTINGS_PATH), { cache: 'no-store', signal: AbortSignal.timeout(1500) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    cached = { cfg: readConfig((await res.json()) as SettingRow[]), at: Date.now() };
  } catch (err) {
    logBackendFailure(PUBLIC_SETTINGS_PATH, err);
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
  return MAINTENANCE_PASSWORD && MAINTENANCE_PASSWORD.length >= 8 ? MAINTENANCE_PASSWORD : null;
}

async function hmac(secret: string, msg: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(msg));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** String comparison whose timing does not reveal where the inputs differ. */
export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Cookie value for a bypass that expires at `exp` (ms since epoch). */
export async function bypassToken(password: string, exp: number): Promise<string> {
  return `${exp}.${await hmac(password, `maintenance-bypass:${exp}`)}`;
}

export async function isValidBypass(value: string | undefined, password: string | null): Promise<boolean> {
  if (!value || !password) return false;
  const exp = Number(value.split('.')[0]);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;
  return constantTimeEqual(await bypassToken(password, exp), value);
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

/**
 * Self-contained maintenance page. The middleware answers with this instead of
 * the app, so it carries its own styles rather than globals.css: it has to
 * render mid-deploy, before any asset of the current build is served. The
 * colours and the serif heading are the site's own tokens, written out.
 */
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
<form method="post" action="${MAINTENANCE_ENDPOINT}">
<input type="hidden" name="next" value="${esc(opts.next)}">
<input type="password" name="password" placeholder="Password" autocomplete="current-password" required aria-label="Team password">
<button type="submit">Unlock</button>
${opts.error ? '<p class="err">Incorrect password.</p>' : ''}
</form></details>`
    : '';
  const links = opts.config.formsOpen
    ? `<p class="links"><a href="${routes.becomeAgent.path}">Become an agent</a><a href="${routes.contact.path}">Contact us</a><a href="${routes.report.path}">Report a problem</a></p>`
    : '';
  const preview = opts.preview
    ? '<div class="pv">Preview - this is what visitors see while maintenance mode is on.</div>'
    : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Down for maintenance | World Direct Link</title>
<style>
:root{--navy:#0b1f3a;--navy-2:#16335c;--gold:#c8960c;--gold-lt:#e3b53a;--ivory:#fafaf7;--on-navy-2:#c3cbd8}
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:2rem 16px;box-sizing:border-box;text-align:center;background:var(--navy);color:var(--on-navy-2);font:16px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:560px}.k{font-size:.8rem;letter-spacing:.15em;text-transform:uppercase;color:var(--gold-lt);margin:0 0 1rem}
h1{font-family:Georgia,serif;font-size:2.25rem;font-weight:400;line-height:1.08;margin:0 0 1rem;color:var(--ivory)}
p{color:var(--on-navy-2)}a{color:var(--gold-lt)}
.msg{white-space:pre-line}.back{color:var(--ivory)}.back strong{color:var(--gold-lt);font-weight:600}
.links{margin-top:1.5rem;font-size:.95rem}.links a{display:inline-block;margin:.25rem .6rem}
.help{margin-top:2rem;font-size:.9rem;color:#8e99aa}
details{margin-top:3rem;font-size:.85rem;color:#8e99aa}summary{cursor:pointer}
form{margin-top:.75rem;display:flex;gap:.5rem;justify-content:center;flex-wrap:wrap}
input{padding:.55rem .75rem;border-radius:4px;border:1px solid var(--navy-2);background:#07142a;color:var(--ivory);min-width:0}
button{padding:.55rem 1rem;border-radius:4px;border:0;background:var(--gold);color:var(--navy);font-weight:600;cursor:pointer}
:focus-visible{outline:2px solid var(--gold-lt);outline-offset:2px}
.err{width:100%;color:#f3a3a3;margin:.25rem 0 0}
.pv{position:fixed;top:0;left:0;right:0;padding:.5rem 16px;background:var(--gold);color:var(--navy);font-size:.85rem;font-weight:600}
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
