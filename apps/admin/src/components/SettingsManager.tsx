'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { Setting } from '@/lib/api';
import { saveSettingsAction, addSettingAction } from '@/lib/actions';

// Friendly metadata for known setting keys. Unknown keys still render with a
// raw editor, so nothing is hidden - this only adds labels and help text.
const KNOWN: Record<string, { label: string; description: string }> = {
  'application.draftTimeoutMinutes': {
    label: 'Application draft timeout (minutes)',
    description: 'How long an unfinished agent application is kept before it expires.',
  },
};

// Keys edited elsewhere (their own controls) or internal bookkeeping - kept out
// of the advanced list. Keys the apps no longer read are hidden too.
const MANAGED = new Set([
  'announcement', 'announcements', 'maintenanceMode', 'maintenance.message', 'maintenance.until', 'maintenance.formsOpen', 'docusign.enabled',
  'sendMoney.enabled', 'sendMoney.transferTime', 'sendMoney.feeNote',
  'application.draftTimeoutMinutes', 'brand.address', 'brand.logo',
  'siteName', 'legalName', 'tagline', 'nmlsId', 'description', 'siteTagline', 'nmls',
  'contactEmail', 'contactPhone', 'footerText',
]);
// cert.* belongs to the training-certificate designer (retired with the portal).
const isAdvanced = (key: string) => !MANAGED.has(key) && !key.startsWith('social.') && !key.startsWith('feature.') && !key.startsWith('__seed__:') && !key.startsWith('cert.');

// If the stored value is a JSON string ("foo"), edit it as plain text and
// re-encode on save; otherwise (numbers, booleans, objects) edit raw.
function decode(raw: string): { text: string; wasJsonString: boolean } {
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed === 'string') return { text: parsed, wasJsonString: true };
  } catch {
    /* not JSON - edit raw */
  }
  return { text: raw, wasJsonString: false };
}

export function SettingRow({ setting }: { setting: Setting }) {
  const meta = KNOWN[setting.key];
  const initial = decode(setting.value);
  const [text, setText] = useState(initial.text);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();

  const longField = initial.text.length > 60 || setting.key === 'description' || setting.key === 'footerText';

  function handleSave() {
    setError('');
    setSaved(false);
    const value = initial.wasJsonString ? JSON.stringify(text) : text;
    startTransition(async () => {
      const result = await saveSettingsAction([{ key: setting.key, value }]);
      if (result.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      } else {
        setError(result.error ?? 'Save failed');
      }
    });
  }

  return (
    <div className="py-4 border-b border-gray-100 last:border-0">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-gray-900">{meta?.label ?? setting.key}</p>
          {meta && <p className="text-xs text-gray-500 mt-0.5">{meta.description}</p>}
          <code className="text-[11px] text-gray-400">{setting.key}</code>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={isPending || text === initial.text}
          className={`flex-shrink-0 px-4 py-2 text-xs font-medium rounded-lg transition-colors disabled:opacity-50 ${
            saved
              ? 'bg-green-100 text-green-700 border border-green-200'
              : 'bg-primary text-white hover:bg-blue-700 disabled:cursor-not-allowed'
          }`}
        >
          {isPending ? 'Saving…' : saved ? 'Saved!' : 'Save'}
        </button>
      </div>
      <div className="mt-2">
        {longField ? (
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        ) : (
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        )}
        {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
      </div>
    </div>
  );
}

// Reads a boolean site setting (fallback if the row is absent/unparseable).
function readBool(settings: Setting[], key: string, fallback: boolean): boolean {
  const row = settings.find((s) => s.key === key);
  if (!row) return fallback;
  try {
    return JSON.parse(row.value) !== false;
  } catch {
    return row.value.trim().toLowerCase() !== 'false';
  }
}

// Reads a string site setting (JSON string or raw), with a fallback.
function readText(settings: Setting[], key: string, fallback: string): string {
  const row = settings.find((s) => s.key === key);
  if (!row) return fallback;
  try {
    const parsed = JSON.parse(row.value);
    return typeof parsed === 'string' ? parsed : fallback;
  } catch {
    return row.value || fallback;
  }
}

// A short-text setting with an inline Save; upserts whether or not it exists.
function FeatureText({
  settingKey,
  label,
  description,
  value,
  maxLength = 60,
  onChanged,
}: {
  settingKey: string;
  label: string;
  description: string;
  value: string;
  maxLength?: number;
  onChanged: (key: string, value: string) => void;
}) {
  const [text, setText] = useState(value);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const dirty = text !== value;

  function save() {
    start(async () => {
      const res = await saveSettingsAction([{ key: settingKey, value: text }]);
      if (res.ok) { onChanged(settingKey, text); setSaved(true); setTimeout(() => setSaved(false), 1800); }
    });
  }

  return (
    <div className="py-3">
      <p className="text-sm font-semibold text-gray-900">{label}</p>
      <p className="text-xs text-gray-500 mb-2">{description}</p>
      <div className="flex items-center gap-2">
        <input
          value={text}
          maxLength={maxLength}
          onChange={(e) => setText(e.target.value)}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />
        <button
          type="button"
          onClick={save}
          disabled={pending || !dirty}
          className="shrink-0 rounded-lg bg-navy px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
        >
          {pending ? 'Saving…' : saved ? 'Saved' : 'Save'}
        </button>
      </div>
      <code className="mt-1 block text-[11px] text-gray-400">{settingKey}</code>
    </div>
  );
}

// A first-class on/off switch for a feature flag stored as a boolean setting.
// Works whether or not the row already exists - toggling upserts it.
function FeatureToggle({
  settingKey,
  label,
  description,
  value,
  onChanged,
}: {
  settingKey: string;
  label: string;
  description: string;
  value: boolean;
  onChanged: (key: string, value: boolean) => void;
}) {
  const [on, setOn] = useState(value);
  const [pending, start] = useTransition();

  function toggle() {
    const next = !on;
    setOn(next);
    start(async () => {
      const res = await saveSettingsAction([{ key: settingKey, value: next }]);
      if (res.ok) onChanged(settingKey, next);
      else setOn(!next); // revert on failure
    });
  }

  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div>
        <p className="text-sm font-semibold text-gray-900">{label}</p>
        <p className="text-xs text-gray-500">{description}</p>
        <code className="text-[11px] text-gray-400">{settingKey}</code>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        disabled={pending}
        onClick={toggle}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50 ${on ? 'bg-green-600' : 'bg-gray-300'}`}
      >
        <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${on ? 'translate-x-5' : 'translate-x-0.5'}`} />
      </button>
    </div>
  );
}

const noop = () => {};

// "YYYY-MM-DDTHH:mm" in this browser's time zone, for <input type="datetime-local">.
function toLocalInput(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Maintenance mode: the switch, the notice's wording and return time, and a preview. */
function MaintenanceSettings({ settings, siteUrl }: { settings: Setting[]; siteUrl: string }) {
  const router = useRouter();
  const [on, setOn] = useState(readBool(settings, 'maintenanceMode', false));
  const savedMessage = readText(settings, 'maintenance.message', '');
  const savedUntil = readText(settings, 'maintenance.until', '');
  const [message, setMessage] = useState(savedMessage);
  const [until, setUntil] = useState('');
  // Local time is only known in the browser - fill after mount (no hydration mismatch).
  useEffect(() => { setUntil(savedUntil ? toLocalInput(savedUntil) : ''); }, [savedUntil]);
  const [status, setStatus] = useState('');
  const [pending, start] = useTransition();
  const untilIso = until ? new Date(until).toISOString() : '';
  // Compared at the input's minute precision.
  const dirty = message.trim() !== savedMessage.trim() || until !== (savedUntil ? toLocalInput(savedUntil) : '');
  const past = !!untilIso && new Date(untilIso).getTime() <= Date.now();

  function saveNotice() {
    start(async () => {
      const res = await saveSettingsAction([
        { key: 'maintenance.message', value: message.trim() },
        { key: 'maintenance.until', value: untilIso },
      ]);
      setStatus(res.ok ? 'Saved' : res.error || 'Save failed');
      if (res.ok) { router.refresh(); setTimeout(() => setStatus(''), 1800); }
    });
  }

  return (
    <div className={`rounded-lg my-1 ${on ? 'border border-amber-300 bg-amber-50 px-4' : ''}`}>
      <FeatureToggle
        settingKey="maintenanceMode"
        label={on ? 'Maintenance mode - ON' : 'Maintenance mode'}
        description={on
          ? 'Visitors see the maintenance page now. Your team can still browse the full site after unlocking it with the MAINTENANCE_PASSWORD set on the server.'
          : 'Replaces the public site with a short maintenance page. Turn it on before a big update and off when you are done.'}
        value={on}
        onChanged={(_, v) => { setOn(v); router.refresh(); }}
      />
      <div className="pb-4 space-y-4">
        <div>
          <label htmlFor="maint-message" className="text-sm font-semibold text-gray-900">Message to visitors</label>
          <p className="text-xs text-gray-500 mb-2">Leave empty for the standard wording. Plain text, up to 280 characters.</p>
          <textarea
            id="maint-message"
            rows={3}
            maxLength={280}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Our website is being updated and will be back shortly. Our agent locations are open as usual."
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
          />
        </div>
        <div>
          <label htmlFor="maint-until" className="text-sm font-semibold text-gray-900">Expected back by (optional)</label>
          <p className="text-xs text-gray-500 mb-2">Shown to visitors in Eastern Time, and hidden automatically once it passes. Search engines are told when to check back.</p>
          <div className="flex flex-wrap items-center gap-2">
            <input
              id="maint-until"
              type="datetime-local"
              value={until}
              onChange={(e) => setUntil(e.target.value)}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
            />
            {until && (
              <button type="button" onClick={() => setUntil('')} className="text-xs font-semibold text-gray-600 underline">Clear</button>
            )}
          </div>
          {past && <p className="mt-1 text-xs text-amber-700">This time has passed, so it won&rsquo;t be shown.</p>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={saveNotice}
            disabled={pending || !dirty}
            className="rounded-lg bg-navy px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
          >
            {pending ? 'Saving…' : 'Save message'}
          </button>
          {siteUrl && (
            <a href={`${siteUrl.replace(/\/$/, '')}/api/maintenance?preview=1`} target="_blank" rel="noreferrer" className="text-xs font-semibold text-navy underline">
              Preview maintenance page{dirty ? ' (save first)' : ''}
            </a>
          )}
          {status && <span className="text-xs text-gray-600" role="status">{status}</span>}
        </div>
        <FeatureToggle
          settingKey="maintenance.formsOpen"
          label="Keep forms open during maintenance"
          description="Agent and teller applications, Contact us, Report a problem and the legal pages they link to stay reachable. Turn off to close the whole site."
          value={readBool(settings, 'maintenance.formsOpen', true)}
          onChanged={noop}
        />
      </div>
    </div>
  );
}

// Brand & trust features on the public site. Defaults match the website's
// (apps/web/src/lib/site-features.ts) so a switch shows the live state before it is ever saved.
const BRAND_FEATURES: { key: string; label: string; description: string; fallback: boolean }[] = [
  { key: 'feature.proofBar', label: 'Proof bar', fallback: true,
    description: 'The strip of company facts (licensed money transmitter, NMLS number, licensed jurisdictions, brand line, Verify on NMLS) on the Send Money, country, region, About, Find an Agent, Become an Agent, Trust & Safety and Press Kit pages.' },
  { key: 'feature.proofBarHome', label: 'Proof bar on the home page', fallback: false,
    description: 'Also show it on the home page, under the country links. Off by default because the home page hero already shows these facts. Needs the Proof bar switch on.' },
  { key: 'feature.recipientNeeds', label: '“What your recipient needs” on country pages', fallback: true,
    description: 'What the recipient should have ready for each payout method (photo ID and reference number, a mobile money account in their name, matching bank details). Check it matches your payout partners before turning it on.' },
  { key: 'feature.requirementFaqs', label: 'Sender and recipient requirement FAQs', fallback: true,
    description: 'Two questions on each country page: “What do I need to send money?” (photo ID) and “What does my recipient need to collect the money?”. Check it matches your ID policy.' },
  { key: 'feature.trustPage', label: 'Trust & Safety page (/trust)', fallback: true,
    description: 'The hub linking licenses, compliance, fraud, complaints and privacy. Off hides the page and its menu links.' },
  { key: 'feature.pressKit', label: 'Press Kit page (/press-kit)', fallback: true,
    description: 'Company description, fact sheet, brand basics and media contact. Off hides the page and its menu links.' },
  { key: 'feature.pressKitFormerName', label: 'Former company name in the Press Kit', fallback: true,
    description: 'Shows “North American Money Transfer, Inc. (renamed in 2018)” in the fact sheet.' },
  { key: 'feature.socialLinks', label: 'Social profile links', fallback: true,
    description: '“Follow us” links in the footer and for search engines, from the Social profiles section below.' },
  { key: 'feature.remittanceFacts', label: '“Did you know?” facts on the home page', fallback: true,
    description: 'Rotating, sourced facts about remittances in the home page’s About section (shown when that section has no image).' },
];

/** On/off switches for the brand & trust features added to the public site. */
export function BrandFeatures({ settings }: { settings: Setting[] }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h2 className="font-semibold text-gray-900 text-sm mb-1">Brand &amp; trust features</h2>
      <p className="text-xs text-gray-500 mb-2">Turn each part on or off. Changes take effect within a minute.</p>
      <div className="divide-y divide-gray-100">
        {BRAND_FEATURES.map((f) => (
          <FeatureToggle
            key={f.key}
            settingKey={f.key}
            label={f.label}
            description={f.description}
            value={readBool(settings, f.key, f.fallback)}
            onChanged={noop}
          />
        ))}
      </div>
    </div>
  );
}

const SOCIAL = [
  { key: 'social.facebook', label: 'Facebook', example: 'https://www.facebook.com/yourpage' },
  { key: 'social.linkedin', label: 'LinkedIn', example: 'https://www.linkedin.com/company/yourcompany' },
  { key: 'social.instagram', label: 'Instagram', example: 'https://www.instagram.com/yourhandle' },
  { key: 'social.tiktok', label: 'TikTok', example: 'https://www.tiktok.com/@yourhandle' },
  { key: 'social.youtube', label: 'YouTube', example: 'https://www.youtube.com/@yourchannel' },
  { key: 'social.x', label: 'X (Twitter)', example: 'https://x.com/yourhandle' },
  { key: 'social.whatsapp', label: 'WhatsApp channel', example: 'https://whatsapp.com/channel/…' },
];

/** Official social profiles - shown in the site footer and given to search engines. */
export function SocialProfiles({ settings }: { settings: Setting[] }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h2 className="font-semibold text-gray-900 text-sm mb-1">Social profiles</h2>
      <p className="text-xs text-gray-500 mb-2">
        Paste the full link to each official profile. Filled-in profiles appear under &ldquo;Follow us&rdquo; in the site footer and are linked to the company in search results. Leave a field empty to hide it. Only https links on the platform&rsquo;s own website are shown.
      </p>
      <div className="divide-y divide-gray-100">
        {SOCIAL.map((p) => (
          <FeatureText
            key={p.key}
            settingKey={p.key}
            label={p.label}
            description={`For example ${p.example}`}
            maxLength={200}
            value={readText(settings, p.key, '')}
            onChanged={noop}
          />
        ))}
      </div>
    </div>
  );
}

/** Website switches: maintenance mode and the Send Money widget. */
export function SiteFeatures({ settings, siteUrl }: { settings: Setting[]; siteUrl: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h2 className="font-semibold text-gray-900 text-sm mb-1">Public website</h2>
      <p className="text-xs text-gray-500 mb-2">Changes take effect within a minute.</p>
      <div className="divide-y divide-gray-100">
        <MaintenanceSettings settings={settings} siteUrl={siteUrl} />
        <FeatureToggle
          settingKey="sendMoney.enabled"
          label="Send Money widget & corridor pages"
          description="The transfer widget on the homepage and the /send-money country pages. Off hides the widget and returns the corridor pages to Not Found."
          value={readBool(settings, 'sendMoney.enabled', true)}
          onChanged={noop}
        />
        <FeatureText
          settingKey="sendMoney.transferTime"
          label="Widget - transfer time"
          description="Shown in the widget's summary line (e.g. “Typically within minutes”). Keep it a general service description - no percentages or guarantees."
          value={readText(settings, 'sendMoney.transferTime', 'Typically within minutes')}
          onChanged={noop}
        />
        <FeatureText
          settingKey="sendMoney.feeNote"
          label="Widget - fee line"
          description="Completes “Rate and fees: …” in the widget's summary line. No dollar figure - a note like “Confirmed at your agent” (the real rate/fee is disclosed at the agent)."
          maxLength={80}
          value={readText(settings, 'sendMoney.feeNote', 'Confirmed at your agent')}
          onChanged={noop}
        />
      </div>
    </div>
  );
}

/** Raw key/value editor for anything without its own control (Super Admin). */
export function AdvancedSettings({ initialSettings }: { initialSettings: Setting[] }) {
  const [settings, setSettings] = useState<Setting[]>(initialSettings.filter((s) => isAdvanced(s.key)));
  const [showAdd, setShowAdd] = useState(false);
  const [addError, setAddError] = useState('');
  const [isPending, startTransition] = useTransition();
  const sorted = [...settings].sort((a, b) => a.key.localeCompare(b.key));
  function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAddError('');
    const fd = new FormData(e.currentTarget);
    const form = e.currentTarget;
    startTransition(async () => {
      const result = await addSettingAction(fd);
      if (result.ok) {
        const key = fd.get('key') as string;
        const value = fd.get('value') as string;
        setSettings((prev) =>
          prev.find((s) => s.key === key)
            ? prev.map((s) => (s.key === key ? { key, value } : s))
            : [...prev, { key, value }],
        );
        setShowAdd(false);
        form.reset();
      } else {
        setAddError(result.error ?? 'Add failed');
      }
    });
  }

  // Collapsed by default: raw key/value editing is rarely needed.
  return (
    <details className="group bg-white rounded-xl border border-gray-200">
      <summary className="flex cursor-pointer list-none items-center justify-between p-6">
        <span>
          <span className="block font-semibold text-gray-900 text-sm">Advanced settings</span>
          <span className="block text-xs text-gray-500 mt-0.5">Raw values the apps read by key. Change only if you know what a key does.</span>
        </span>
        <span aria-hidden="true" className="text-gray-400 transition-transform group-open:rotate-90">▶</span>
      </summary>
      <div className="border-t border-gray-100 px-6 pb-6">

        {settings.length === 0 ? (
          <p className="text-sm text-gray-400 py-4 text-center">No advanced settings.</p>
        ) : (
          <div>
            {sorted.map((s) => (
              <SettingRow key={s.key} setting={s} />
            ))}
          </div>
        )}

        <div className="flex items-center justify-between mt-4 mb-4">
          <h3 className="font-semibold text-gray-900 text-sm">Add a setting</h3>
          {!showAdd && (
            <button onClick={() => setShowAdd(true)} className="text-sm text-primary hover:underline">
              + Add
            </button>
          )}
        </div>

        {showAdd && (
          <form onSubmit={handleAdd} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Key *</label>
              <input
                name="key"
                required
                placeholder="setting_key"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Value *</label>
              <textarea
                name="value"
                required
                rows={2}
                placeholder="Setting value"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            {addError && <p className="text-red-500 text-xs">{addError}</p>}
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={isPending}
                className="px-4 py-2 bg-primary text-white text-xs font-medium rounded-lg hover:bg-blue-700 disabled:opacity-60"
              >
                {isPending ? 'Adding…' : 'Add setting'}
              </button>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="px-4 py-2 border border-gray-300 text-gray-700 text-xs font-medium rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </details>
  );
}
