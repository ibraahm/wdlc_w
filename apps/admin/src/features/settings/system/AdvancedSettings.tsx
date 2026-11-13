'use client';

import { useState } from 'react';
import { useAction } from '@/lib/use-action';
import type { Setting } from '@/features/settings/types';
import { addSettingAction } from '@/features/settings/actions';
import { SettingRow } from '@/features/settings/controls';
import { inputCls } from '@/components/ui-admin';
import { isAdvancedKey } from './advanced-keys';

/** Raw key/value editor for anything without its own control (Super Admin). */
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
                className={inputCls}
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
