'use client';

import { useState } from 'react';
import { useAction } from '@/lib/use-action';
import type { Setting } from '@/features/settings/types';
import { addSettingAction } from '@/features/settings/actions';
import { SettingRow } from '@/features/settings/controls';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { ErrorText } from '@/components/ui/ErrorText';
import { isAdvancedKey } from './advanced-keys';

/** Raw key/value editor for anything without its own control. */
export default function AdvancedSettings({ initialSettings }: { initialSettings: Setting[] }) {
  const [settings, setSettings] = useState<Setting[]>(initialSettings.filter((s) => isAdvancedKey(s.key)));
  const [showAdd, setShowAdd] = useState(false);
  const { run, pending: isPending, error: addError } = useAction();
  const sorted = [...settings].sort((a, b) => a.key.localeCompare(b.key));
  function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const added = { key: new FormData(form).get('key') as string, value: new FormData(form).get('value') as string };
    run(() => addSettingAction(added.key, added.value), {
      onDone: () => {
        setSettings((prev) => [...prev.filter((s) => s.key !== added.key), added]);
        setShowAdd(false);
        form.reset();
      },
      refresh: false,
    });
  }

  // Collapsed by default: raw key/value editing is rarely needed.
  return (
    <details className="card group">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-lg px-5 py-4 [&::-webkit-details-marker]:hidden">
        <span>
          <span className="card-title block">Advanced settings</span>
          <span className="card-desc block">Raw values the apps read by key. Change only if you know what a key does.</span>
        </span>
        <span aria-hidden="true" className="text-muted transition-transform group-open:rotate-90">▶</span>
      </summary>
      <div className="space-y-5 border-t p-5">
        {settings.length === 0 ? (
          <p className="empty-note">No advanced settings.</p>
        ) : (
          <div className="settings">
            {sorted.map((s) => (
              <SettingRow key={s.key} setting={s} />
            ))}
          </div>
        )}

        {showAdd ? (
          <form onSubmit={handleAdd} className="space-y-4 border-t pt-5">
            <h3 className="card-title">Add a setting</h3>
            <Field label="Key *" name="key" required controlClassName="font-mono" placeholder="setting_key" />
            <Field as="textarea" label="Value *" name="value" required rows={2} placeholder="Setting value" />
            <ErrorText>{addError}</ErrorText>
            <div className="form-actions">
              <Button type="submit" disabled={isPending}>
                {isPending ? 'Adding…' : 'Add setting'}
              </Button>
              <Button variant="secondary" onClick={() => setShowAdd(false)}>
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          <Button variant="secondary" onClick={() => setShowAdd(true)}>
            Add a setting
          </Button>
        )}
      </div>
    </details>
  );
}
