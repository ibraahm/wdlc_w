'use client';

// The editors a single setting is changed with; each saves on its own.
import { useState } from 'react';
import { useAction } from '@/lib/use-action';
import { useSavedFlash } from '@/lib/use-saved-flash';
import type { Setting } from '@/features/settings/types';
import { saveSettingsAction } from '@/features/settings/actions';
import { editableSetting } from '@/features/settings/codec';
import { inputCls } from '@/components/ui-admin';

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

  return (
    <div className="py-4 border-b border-gray-100 last:border-0">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-gray-900">{label ?? setting.key}</p>
          {description && <p className="text-xs text-gray-500 mt-0.5">{description}</p>}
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
            className={inputCls}
          />
        ) : (
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            className={inputCls}
          />
        )}
        {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
      </div>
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
