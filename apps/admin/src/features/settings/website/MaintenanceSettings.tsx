'use client';

import { useState } from 'react';
import {
  MAINTENANCE_DEFAULT_MESSAGE,
  MAINTENANCE_DEFAULTS,
  MAINTENANCE_KEYS,
  MAINTENANCE_MESSAGE_MAX,
} from '@wdlc/shared/public-site/settings';
import { maintenanceActionUrl } from '@wdlc/shared/public-site/maintenance';
import type { Setting } from '@/features/settings/types';
import { settingFlag, settingText } from '@/features/settings/codec';
import { FeatureToggle } from '@/features/settings/controls';
import { saveSettingsAction } from '@/features/settings/actions';
import { PUBLIC_WEB_URL } from '@/lib/public-env';
import { Card } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { SaveButton } from '@/components/ui/SaveButton';
import { Alert } from '@/components/ui/Alert';
import { useAction } from '@/lib/use-action';
import { useSavedFlash } from '@/lib/use-saved-flash';

/** An ISO instant as a value for <input type="datetime-local">, in this browser's zone. */
function toLocalInput(iso: string): string {
  const t = iso ? new Date(iso) : null;
  if (!t || Number.isNaN(t.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}T${pad(t.getHours())}:${pad(t.getMinutes())}`;
}

/** Maintenance mode: the switch, what the notice says, and when we expect to be back. */
export default function MaintenanceSettings({ settings }: { settings: Setting[] }) {
  const on = settingFlag(settings, MAINTENANCE_KEYS.on, MAINTENANCE_DEFAULTS.on);
  const [live, setLive] = useState(on);

  const savedMessage = settingText(settings, MAINTENANCE_KEYS.message);
  const savedUntil = toLocalInput(settingText(settings, MAINTENANCE_KEYS.until));
  const [message, setMessage] = useState(savedMessage);
  const [until, setUntil] = useState(savedUntil);
  const [saved, flashSaved] = useSavedFlash();
  const { run, pending, error } = useAction();

  const dirty = message !== savedMessage || until !== savedUntil;
  const previewUrl = PUBLIC_WEB_URL ? `${PUBLIC_WEB_URL.replace(/\/$/, '')}${maintenanceActionUrl('preview')}` : null;

  function save() {
    const iso = until && !Number.isNaN(Date.parse(until)) ? new Date(until).toISOString() : '';
    run(
      () =>
        saveSettingsAction([
          { key: MAINTENANCE_KEYS.message, value: message.trim() },
          { key: MAINTENANCE_KEYS.until, value: iso },
        ]),
      { onDone: flashSaved, refresh: false },
    );
  }

  return (
    <Card
      title="Maintenance mode"
      description="Replaces the public website with a notice. The admin console and the API are unaffected."
    >
      <div className="settings">
        <FeatureToggle
          settingKey={MAINTENANCE_KEYS.on}
          label="Maintenance mode"
          description="On: visitors get the maintenance notice instead of the website, with a 503 so search engines come back later."
          value={on}
          onChanged={setLive}
        />
        {live && (
          <Alert tone="warning">
            The public website is showing the maintenance notice.
            {previewUrl && (
              <>
                {' '}
                <a className="underline" href={previewUrl} target="_blank" rel="noopener noreferrer">
                  See what visitors see
                </a>
                .
              </>
            )}
          </Alert>
        )}
        <FeatureToggle
          settingKey={MAINTENANCE_KEYS.formsOpen}
          label="Keep the public forms open"
          description="Leaves the agent application, contact, report-a-problem and legal pages reachable during maintenance, so the public can still get through."
          value={settingFlag(settings, MAINTENANCE_KEYS.formsOpen, MAINTENANCE_DEFAULTS.formsOpen)}
        />
        <Field
          as="textarea"
          rows={3}
          label="What the notice says"
          maxLength={MAINTENANCE_MESSAGE_MAX}
          help={`Up to ${MAINTENANCE_MESSAGE_MAX} characters. Left empty: “${MAINTENANCE_DEFAULT_MESSAGE}”`}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
        <Field
          type="datetime-local"
          label="Expected back (optional)"
          help="Shown on the notice in Eastern Time, and sent as Retry-After. Picked in your own time zone. Once it passes, the notice stops naming a time."
          value={until}
          onChange={(e) => setUntil(e.target.value)}
        />
        {error && <Alert tone="danger">{error}</Alert>}
        <div>
          <SaveButton dirty={dirty} pending={pending} saved={saved} onClick={save} />
        </div>
      </div>
    </Card>
  );
}
