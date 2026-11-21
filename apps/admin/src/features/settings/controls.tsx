'use client';

// The editors a single setting is changed with; each saves on its own.
import { useState } from 'react';
import { useAction } from '@/lib/use-action';
import { useSavedFlash } from '@/lib/use-saved-flash';
import type { Setting } from '@/features/settings/types';
import { saveSettingsAction } from '@/features/settings/actions';
import { editableSetting } from '@/features/settings/codec';
import { SaveButton } from '@/components/ui/SaveButton';
import { Field } from '@/components/ui/Field';
import { Switch } from '@/components/ui/Switch';

/** The key a setting is stored under, for whoever needs to find it in the raw list. */
function SettingKey({ children }: { children: string }) {
  return <code className="whitespace-nowrap font-mono text-xs">{children}</code>;
}

/** Raw editor for one setting; label and help text are optional. */
export function SettingRow({ setting, label, description }: { setting: Setting; label?: string; description?: string }) {
  const initial = editableSetting(setting.value);
  const [text, setText] = useState(initial.text);
  const [saved, flashSaved] = useSavedFlash();
  const { run, pending: isPending, error } = useAction();

  const longField = initial.text.length > 60 || setting.key === 'description' || setting.key === 'footerText';

  function handleSave() {
    run(() => saveSettingsAction([{ key: setting.key, value: initial.encode(text) }]), { onDone: flashSaved, refresh: false });
  }

  const save = <SaveButton dirty={text !== initial.text} pending={isPending} saved={saved} onClick={handleSave} />;
  // An advanced setting has no description and is labelled by its key.
  const help = description && <>{description} <SettingKey>{setting.key}</SettingKey></>;

  return (
    <div>
      {longField ? (
        <>
          <Field as="textarea" label={label ?? setting.key} help={help} error={error} value={text} onChange={(e) => setText(e.target.value)} rows={3} />
          <div className="mt-3">{save}</div>
        </>
      ) : (
        <Field label={label ?? setting.key} help={help} error={error} value={text} onChange={(e) => setText(e.target.value)} trailing={save} />
      )}
    </div>
  );
}

// A short-text setting with an inline Save; upserts whether or not it exists.
export function FeatureText({
  settingKey,
  label,
  description,
  value,
  maxLength = 60,
}: {
  settingKey: string;
  label: string;
  description: string;
  value: string;
  maxLength?: number;
}) {
  const [text, setText] = useState(value);
  const [saved, flashSaved] = useSavedFlash();
  const { run, pending } = useAction();
  const dirty = text !== value;

  function save() {
    run(() => saveSettingsAction([{ key: settingKey, value: text }]), { onDone: flashSaved, refresh: false });
  }

  return (
    <div>
      <Field
        label={label}
        help={<>{description} <SettingKey>{settingKey}</SettingKey></>}
        value={text}
        maxLength={maxLength}
        onChange={(e) => setText(e.target.value)}
        trailing={<SaveButton dirty={dirty} pending={pending} saved={saved} onClick={save} />}
      />
    </div>
  );
}

// A first-class on/off switch for a feature flag stored as a boolean setting.
// Works whether or not the row already exists - toggling upserts it.
export function FeatureToggle({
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
  onChanged?: (value: boolean) => void;
}) {
  const [on, setOn] = useState(value);
  const { run, pending } = useAction();

  // Flips at once and reverts if the save fails.
  function toggle() {
    const next = !on;
    setOn(next);
    run(() => saveSettingsAction([{ key: settingKey, value: next }]), {
      onDone: () => onChanged?.(next),
      onError: () => setOn(!next),
      refresh: false,
    });
  }

  return (
    <div className="flex items-center justify-between gap-6">
      <div className="min-w-0">
        <p className="text-base font-medium text-navy">{label}</p>
        <p className="mt-0.5 text-sm text-muted">{description} <SettingKey>{settingKey}</SettingKey></p>
      </div>
      <Switch checked={on} onChange={toggle} disabled={pending} label={label} labelHidden />
    </div>
  );
}
