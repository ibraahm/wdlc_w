'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  MAINTENANCE_DEFAULT_MESSAGE,
  MAINTENANCE_DEFAULTS,
  MAINTENANCE_KEYS,
  MAINTENANCE_MESSAGE_MAX,
  SEND_MONEY_DEFAULTS,
  SEND_MONEY_KEYS,
  SEND_MONEY_MAX_LENGTH,
} from '@wdlc/shared/public-site/settings';
import { maintenanceActionUrl } from '@wdlc/shared/public-site/maintenance';
import { useAction } from '@/lib/use-action';
import { useSavedFlash } from '@/lib/use-saved-flash';
import type { Setting } from '@/features/settings/types';
import { saveSettingsAction } from '@/features/settings/actions';
import { settingFlag, settingText } from '@/features/settings/codec';
import { FeatureText, FeatureToggle } from '@/features/settings/controls';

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
  const [on, setOn] = useState(settingFlag(settings, MAINTENANCE_KEYS.on, MAINTENANCE_DEFAULTS.on));
  const savedMessage = settingText(settings, MAINTENANCE_KEYS.message, '');
  const savedUntil = settingText(settings, MAINTENANCE_KEYS.until, '');
  const [message, setMessage] = useState(savedMessage);
  const [until, setUntil] = useState('');
  // Local time is only known in the browser - fill after mount (no hydration mismatch).
  useEffect(() => { setUntil(savedUntil ? toLocalInput(savedUntil) : ''); }, [savedUntil]);
  const [saved, flashSaved] = useSavedFlash();
  const { run, pending, error } = useAction();
  const status = saved ? 'Saved' : error;
  const untilIso = until ? new Date(until).toISOString() : '';
  // Compared at the input's minute precision.
  const dirty = message.trim() !== savedMessage.trim() || until !== (savedUntil ? toLocalInput(savedUntil) : '');
  const past = !!untilIso && new Date(untilIso).getTime() <= Date.now();

  function saveNotice() {
    run(
      () =>
        saveSettingsAction([
          { key: MAINTENANCE_KEYS.message, value: message.trim() },
          { key: MAINTENANCE_KEYS.until, value: untilIso },
        ]),
      { onDone: flashSaved },
    );
  }

  return (
    <div className={`rounded-lg my-1 ${on ? 'border border-amber-300 bg-amber-50 px-4' : ''}`}>
      <FeatureToggle
        settingKey={MAINTENANCE_KEYS.on}
        label={on ? 'Maintenance mode - ON' : 'Maintenance mode'}
        description={on
          ? 'Visitors see the maintenance page now. Your team can still browse the full site after unlocking it with the MAINTENANCE_PASSWORD set on the server.'
          : 'Replaces the public site with a short maintenance page. Turn it on before a big update and off when you are done.'}
        value={on}
        onChanged={(v) => { setOn(v); router.refresh(); }}
      />
      <div className="pb-4 space-y-4">
        <div>
          <label htmlFor="maint-message" className="text-sm font-semibold text-gray-900">Message to visitors</label>
          <p className="text-xs text-gray-500 mb-2">Leave empty for the standard wording. Plain text, up to {MAINTENANCE_MESSAGE_MAX} characters.</p>
          <textarea
            id="maint-message"
            rows={3}
            maxLength={MAINTENANCE_MESSAGE_MAX}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={MAINTENANCE_DEFAULT_MESSAGE}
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
            <a href={`${siteUrl.replace(/\/$/, '')}${maintenanceActionUrl('preview')}`} target="_blank" rel="noreferrer" className="text-xs font-semibold text-navy underline">
              Preview maintenance page{dirty ? ' (save first)' : ''}
            </a>
          )}
          {status && <span className="text-xs text-gray-600" role="status">{status}</span>}
        </div>
        <FeatureToggle
          settingKey={MAINTENANCE_KEYS.formsOpen}
          label="Keep forms open during maintenance"
          description="Agent and teller applications, Contact us, Report a problem and the legal pages they link to stay reachable. Turn off to close the whole site."
          value={settingFlag(settings, MAINTENANCE_KEYS.formsOpen, MAINTENANCE_DEFAULTS.formsOpen)}
        />
      </div>
    </div>
  );
}

/** Website switches: maintenance mode and the Send Money widget. */
export default function SiteFeatures({ settings, siteUrl }: { settings: Setting[]; siteUrl: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h2 className="font-semibold text-gray-900 text-sm mb-1">Public website</h2>
      <p className="text-xs text-gray-500 mb-2">Changes take effect within a minute.</p>
      <div className="divide-y divide-gray-100">
        <MaintenanceSettings settings={settings} siteUrl={siteUrl} />
        <FeatureToggle
          settingKey={SEND_MONEY_KEYS.enabled}
          label="Send Money widget & corridor pages"
          description="The transfer widget on the homepage and the /send-money country pages. Off hides the widget and returns the corridor pages to Not Found."
          value={settingFlag(settings, SEND_MONEY_KEYS.enabled, SEND_MONEY_DEFAULTS.enabled)}
        />
        <FeatureText
          settingKey={SEND_MONEY_KEYS.transferTime}
          label="Widget - transfer time"
          maxLength={SEND_MONEY_MAX_LENGTH.transferTime}
          description="Shown in the widget's summary line (e.g. “Typically within minutes”). Keep it a general service description - no percentages or guarantees."
          value={settingText(settings, SEND_MONEY_KEYS.transferTime, SEND_MONEY_DEFAULTS.transferTime)}
        />
        <FeatureText
          settingKey={SEND_MONEY_KEYS.feeNote}
          label="Widget - fee line"
          description="Completes “Rate and fees: …” in the widget's summary line. No dollar figure - a note like “Confirmed at your agent” (the real rate/fee is disclosed at the agent)."
          maxLength={SEND_MONEY_MAX_LENGTH.feeNote}
          value={settingText(settings, SEND_MONEY_KEYS.feeNote, SEND_MONEY_DEFAULTS.feeNote)}
        />
      </div>
    </div>
  );
}
