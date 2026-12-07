'use client';

import { useState } from 'react';
import {
  ANNOUNCEMENT_BLANK,
  ANNOUNCEMENT_KEYS,
  ANNOUNCEMENT_MAX_LENGTH,
  ANNOUNCEMENT_PLACEMENTS,
  ANNOUNCEMENT_VARIANTS,
  MAX_ANNOUNCEMENTS,
  announcementShows,
  readAnnouncements,
  type Announcement,
} from '@wdlc/shared/public-site/settings';
import type { Setting } from '@/features/settings/types';
import { settingJson } from '@/features/settings/codec';
import { saveSettingsAction } from '@/features/settings/actions';
import { Card } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { Switch } from '@/components/ui/Switch';
import { SaveButton } from '@/components/ui/SaveButton';
import { Alert } from '@/components/ui/Alert';
import { Badge, type Tone } from '@/components/ui/Status';
import { useAction } from '@/lib/use-action';
import { useSavedFlash } from '@/lib/use-saved-flash';

const PLACEMENT_LABEL: Record<Announcement['placement'], string> = {
  bar: 'Bar across the top',
  popup: 'Centred popup',
  both: 'Both',
};
const VARIANT_LABEL: Record<Announcement['variant'], string> = {
  info: 'Info (navy)',
  warning: 'Warning (cream)',
  alert: 'Alert (red)',
};

/** Pads what is stored out to the fixed set of slots the editor shows. */
function toSlots(stored: unknown): Announcement[] {
  const saved = readAnnouncements(stored);
  return Array.from({ length: MAX_ANNOUNCEMENTS }, (_, i) => saved[i] ?? { ...ANNOUNCEMENT_BLANK });
}

function summarize(a: Announcement): { tone: Tone; text: string } {
  if (!a.enabled) return { tone: 'neutral', text: 'Off' };
  if (!a.message.trim()) return { tone: 'warning', text: 'No message' };
  return { tone: 'success', text: `Showing - ${PLACEMENT_LABEL[a.placement].toLowerCase()}` };
}

/**
 * The site notices, edited together because they are stored as one list. Only
 * a notice that is on and has a message shows on the site; the preview line on
 * each slot says which of them the public is seeing.
 */
export default function AnnouncementSettings({ settings }: { settings: Setting[] }) {
  const stored = settingJson(settings, ANNOUNCEMENT_KEYS.list) ?? settingJson(settings, ANNOUNCEMENT_KEYS.legacySingle);
  const [initial, setInitial] = useState(() => toSlots(stored));
  const [slots, setSlots] = useState(initial);
  // Which panels are expanded. Set once from what was saved, then owned by the
  // reader: tying it to `enabled` would shut the panel under them the moment
  // they switched a notice off, mid-edit.
  const [open, setOpen] = useState(() => initial.map((a) => a.enabled && !!a.message.trim()));
  const [saved, flashSaved] = useSavedFlash();
  const { run, pending, error } = useAction();

  const dirty = JSON.stringify(slots) !== JSON.stringify(initial);
  const liveCount = slots.filter((a) => announcementShows(a, 'bar') || announcementShows(a, 'popup')).length;

  function edit(i: number, patch: Partial<Announcement>) {
    setSlots((prev) => prev.map((a, j) => (j === i ? { ...a, ...patch } : a)));
  }

  function save() {
    // Stored as the full list so a slot turned off keeps its wording for next time.
    run(() => saveSettingsAction([{ key: ANNOUNCEMENT_KEYS.list, value: slots }]), {
      onDone: () => {
        setInitial(slots);
        flashSaved();
      },
      refresh: false,
    });
  }

  return (
    <Card
      title="Announcements"
      description={`Up to ${MAX_ANNOUNCEMENTS} notices on the public site. ${liveCount === 0 ? 'None are showing.' : `${liveCount} showing.`} Changes take effect within a minute.`}
    >
      <div className="space-y-4">
        {slots.map((a, i) => {
          const state = summarize(a);
          return (
            <details
              key={i}
              className="rounded border border-line"
              open={open[i]}
              onToggle={(e) => {
                const isOpen = (e.currentTarget as HTMLDetailsElement).open;
                setOpen((prev) => (prev[i] === isOpen ? prev : prev.map((v, j) => (j === i ? isOpen : v))));
              }}
            >
              <summary className="flex cursor-pointer items-center gap-3 p-3 text-sm font-medium text-navy">
                <span className="flex-1">Notice {i + 1}</span>
                <Badge tone={state.tone}>{state.text}</Badge>
              </summary>
              <div className="settings border-t border-line p-3">
                <div className="flex items-center justify-between gap-6">
                  <p className="text-sm text-muted">Show this notice on the public site.</p>
                  <Switch
                    checked={a.enabled}
                    onChange={(enabled) => edit(i, { enabled })}
                    label={`Notice ${i + 1} on`}
                    labelHidden
                  />
                </div>
                <Field
                  as="select"
                  label="Where it shows"
                  value={a.placement}
                  onChange={(e) => edit(i, { placement: e.target.value as Announcement['placement'] })}
                >
                  {ANNOUNCEMENT_PLACEMENTS.map((p) => (
                    <option key={p} value={p}>{PLACEMENT_LABEL[p]}</option>
                  ))}
                </Field>
                <Field
                  as="select"
                  label="Style"
                  value={a.variant}
                  onChange={(e) => edit(i, { variant: e.target.value as Announcement['variant'] })}
                >
                  {ANNOUNCEMENT_VARIANTS.map((v) => (
                    <option key={v} value={v}>{VARIANT_LABEL[v]}</option>
                  ))}
                </Field>
                <Field
                  label="Heading (optional)"
                  maxLength={ANNOUNCEMENT_MAX_LENGTH.title}
                  value={a.title}
                  onChange={(e) => edit(i, { title: e.target.value })}
                />
                <Field
                  as="textarea"
                  rows={2}
                  label="Message"
                  maxLength={ANNOUNCEMENT_MAX_LENGTH.message}
                  help="The notice does not show without this."
                  value={a.message}
                  onChange={(e) => edit(i, { message: e.target.value })}
                />
                <Field
                  label="Link (optional)"
                  maxLength={ANNOUNCEMENT_MAX_LENGTH.url}
                  help="A page on the site (/us/support/contact) or a full https:// address. Anything else is ignored."
                  value={a.link}
                  onChange={(e) => edit(i, { link: e.target.value })}
                />
                <Field
                  label="Link text"
                  maxLength={ANNOUNCEMENT_MAX_LENGTH.linkLabel}
                  help="Defaults to “Learn more”."
                  value={a.linkLabel}
                  onChange={(e) => edit(i, { linkLabel: e.target.value })}
                />
                <Field
                  label="Image URL (optional)"
                  maxLength={ANNOUNCEMENT_MAX_LENGTH.url}
                  help="A full https:// image address. Shown small on a bar, across the top of a popup."
                  value={a.imageUrl}
                  onChange={(e) => edit(i, { imageUrl: e.target.value })}
                />
              </div>
            </details>
          );
        })}
        {error && <Alert tone="danger">{error}</Alert>}
        <SaveButton dirty={dirty} pending={pending} saved={saved} onClick={save} />
      </div>
    </Card>
  );
}
