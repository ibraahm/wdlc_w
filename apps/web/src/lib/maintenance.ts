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
import { company } from './company';
import { MAINTENANCE_PASSWORD } from './env';
import { routes } from './routes';
import { decodeSettings, type SettingRow } from './settings';

/** Admin settings that shape the maintenance page. */
export type MaintenanceConfig = {
  on: boolean;
  message: string;
  formsOpen: boolean;
};

function readConfig(rows: SettingRow[]): MaintenanceConfig {
  const settings = decodeSettings(rows);
  const message = settings[MAINTENANCE_KEYS.message];
  return {
    on: settingFlag(settings[MAINTENANCE_KEYS.on], MAINTENANCE_DEFAULTS.on),
    message:
      typeof message === 'string' && message.trim()
        ? message.trim().slice(0, MAINTENANCE_MESSAGE_MAX)
        : MAINTENANCE_DEFAULT_MESSAGE,
    formsOpen: settingFlag(settings[MAINTENANCE_KEYS.formsOpen], MAINTENANCE_DEFAULTS.formsOpen),
  };
}

// The gate runs in the edge middleware on every page request, where Next's
// data cache (lib/backend fetchJson) is not available and a slow backend must
// not hold pages up. So it keeps its own short in-memory cache, a hard timeout,
// and on failure the last known state.
const TTL_MS = 15_000;
let cached: { cfg: MaintenanceConfig; at: number } | null = null;
// The refresh in flight, shared by every request that arrives during it, so a
// busy moment at the end of the TTL makes one call to the API and not hundreds.
let refreshing: Promise<MaintenanceConfig> | null = null;

async function refresh(): Promise<MaintenanceConfig> {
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

export async function loadConfig(fresh = false): Promise<MaintenanceConfig> {
  if (!fresh && cached && Date.now() - cached.at < TTL_MS) return cached.cfg;
  refreshing ??= refresh().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

/** What the 503 tells crawlers to wait before trying again. */
export const RETRY_AFTER_SECONDS = 1800;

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

/**
 * Self-contained maintenance page. The middleware answers with this instead of
 * the app, so it carries its own styles rather than globals.css: it has to
 * render mid-deploy, before any asset of the current build is served. The
 * brand lockup, colours and serif are the site header's own, written out.
 */
export function maintenanceHtml(opts: {
  canUnlock: boolean;
  error?: boolean;
  next: string;
  config: Pick<MaintenanceConfig, 'message' | 'formsOpen'>;
  preview?: boolean;
}): string {
  const unlock = opts.canUnlock && !opts.preview
    ? `<details${opts.error ? ' open' : ''}><summary>Team access</summary>
<form method="post" action="${MAINTENANCE_ENDPOINT}">
<input type="hidden" name="next" value="${esc(opts.next)}">
<input type="password" name="password" placeholder="Password" autocomplete="current-password" required aria-label="Team password">
<button type="submit">Unlock</button>
${opts.error ? '<p class="err" role="alert">Incorrect password.</p>' : ''}
</form></details>`
    : '';
  const open: [string, string][] = [
    ['Become an agent', routes.becomeAgent.path],
    ['Contact us', routes.contact.path],
    ['Report a problem', routes.report.path],
  ];
  const links = opts.config.formsOpen
    ? `<nav class="open" aria-label="Still available">${open
        .map(([label, href]) => `<a href="${href}">${label}</a>`)
        .join('')}</nav>`
    : '';
  const preview = opts.preview
    ? '<p class="pv">Preview - this is what visitors see while maintenance mode is on.</p>'
    : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Down for maintenance | ${esc(company.shortName)}</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='6' fill='%230b1f3a'/%3E%3Ctext x='16' y='23' font-family='Georgia,serif' font-size='19' fill='%23c8960c' text-anchor='middle'%3EW%3C/text%3E%3C/svg%3E">
<style>
:root{--navy:#0b1f3a;--gold:#c8960c;--gold-lt:#e3b53a;--ivory:#fafaf7;--fg:#c3cbd8;--dim:#8e99aa;--line:rgba(250,250,247,.14)}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:flex;flex-direction:column;background:var(--navy);color:var(--fg);font:16px/1.65 system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-text-size-adjust:100%}
main{margin:auto;width:100%;max-width:34rem;padding:3rem 20px;text-align:center}
a{color:var(--gold-lt)}
.brand{margin:0}
.bm{display:block;font-family:Georgia,serif;font-size:1.5rem;line-height:1.1;color:var(--ivory)}
.bs{display:block;margin-top:5px;font-size:.6875rem;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:var(--gold-lt)}
hr{height:1px;margin:1.75rem 0;border:0;background:var(--line)}
h1{margin:0 0 .75rem;font-family:Georgia,serif;font-size:clamp(2rem,7vw,2.5rem);font-weight:400;line-height:1.1;color:var(--ivory);text-wrap:balance}
.msg{margin:0;white-space:pre-line;text-wrap:pretty}
.open{display:flex;flex-wrap:wrap;gap:.5rem;margin-top:2rem}
.open a{flex:1 1 9.5rem;padding:.7rem .9rem;border:1px solid var(--line);border-radius:4px;color:var(--fg);font-size:.9375rem;text-decoration:none;transition:border-color 150ms,color 150ms}
.open a:hover{border-color:var(--gold-lt);color:var(--ivory)}
.help{margin:2rem 0 0;font-size:.875rem;color:var(--dim)}
details{margin-top:2.5rem}
summary{cursor:pointer;list-style:none;font-size:.8125rem;color:var(--dim)}
summary::-webkit-details-marker{display:none}
summary:hover{color:var(--ivory)}
form{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center;margin-top:.875rem}
input{flex:1 1 11rem;max-width:15rem;min-width:0;padding:.6rem .75rem;border:1px solid var(--line);border-radius:4px;background:#07142a;color:var(--ivory);font:inherit;font-size:.9375rem}
button{padding:.6rem 1.25rem;border:0;border-radius:4px;background:var(--gold);color:var(--navy);font:inherit;font-size:.9375rem;font-weight:600;cursor:pointer}
.err{width:100%;margin:.25rem 0 0;font-size:.875rem;color:#f3a3a3}
.pv{margin:0;padding:.6rem 20px;background:var(--gold);color:var(--navy);font-size:.8125rem;font-weight:600;text-align:center}
:focus-visible{outline:2px solid var(--gold-lt);outline-offset:2px}
@media (max-width:30rem){.open{flex-direction:column}.open a{flex:0 0 auto}}
</style></head><body>${preview}<main>
<p class="brand"><span class="bm">${esc(company.shortName)}</span><span class="bs">${esc(company.tagline)}</span></p>
<hr>
<h1>We&rsquo;ll be right back</h1>
<p class="msg">${esc(opts.config.message)}</p>
${links}
<p class="help">Need help now? Email <a href="mailto:${esc(company.email)}">${esc(company.email)}</a> or call <a href="tel:${esc(company.tollFree)}">${esc(company.tollFree)}</a>.</p>
${unlock}
</main></body></html>`;
}
