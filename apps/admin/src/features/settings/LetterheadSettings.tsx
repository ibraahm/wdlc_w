'use client';

import { useState } from 'react';
import { readAsDataUrl } from '@/lib/image';
import { useAction } from '@/lib/use-action';
import { useSavedFlash } from '@/lib/use-saved-flash';
import { saveSettingsAction } from '@/features/settings/actions';
import { LETTERHEAD_KEYS } from '@/features/settings/keys';

const MAX_BYTES = 500 * 1024;

// Logo and address printed in the header of application and due-diligence
// PDFs (settings brand.logo as a data URL, brand.address as text).
export default function LetterheadSettings({ logo: initialLogo, address: initialAddress }: { logo: string | null; address: string }) {
  const [logo, setLogo] = useState(initialLogo);
  const [address, setAddress] = useState(initialAddress);
  const [saved, setSaved] = useState({ logo: initialLogo, address: initialAddress });
  const [done, flashDone] = useSavedFlash();
  const { run, pending, error, setError } = useAction();
  const dirty = logo !== saved.logo || address !== saved.address;

  function pick(file?: File) {
    setError('');
    if (!file) return;
    if (!/^image\/(png|jpeg)$/.test(file.type)) return setError('Use a PNG or JPEG image.');
    if (file.size > MAX_BYTES) return setError('Keep the logo under 500 KB.');
    readAsDataUrl(file, setLogo);
  }

  function save() {
    const next = { logo, address: address.trim() };
    run(
      () =>
        saveSettingsAction([
          { key: LETTERHEAD_KEYS.logo, value: next.logo },
          { key: LETTERHEAD_KEYS.address, value: next.address },
        ]),
      { onDone: () => { setSaved(next); flashDone(); }, refresh: false },
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h2 className="font-semibold text-gray-900 text-sm">PDF letterhead</h2>
      <p className="text-xs text-gray-500 mt-0.5 mb-4">Printed at the top of generated application and due-diligence PDFs.</p>

      <p className="text-sm font-semibold text-gray-900 mb-2">Logo</p>
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex h-16 w-44 items-center justify-center rounded-lg border border-dashed border-gray-300 bg-gray-50">
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} alt="Letterhead logo" className="max-h-12 max-w-[10rem] object-contain" />
          ) : (
            <span className="text-xs text-gray-400">No logo</span>
          )}
        </div>
        <label className="cursor-pointer rounded-lg border border-gray-300 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50">
          {logo ? 'Replace' : 'Upload'}
          <input type="file" accept="image/png,image/jpeg" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
        </label>
        {logo && (
          <button type="button" onClick={() => setLogo(null)} className="text-xs font-semibold text-red-600 hover:underline">
            Remove
          </button>
        )}
      </div>
      <p className="mt-1 text-[11px] text-gray-400">PNG or JPEG, under 500 KB. A wide logo on a transparent background prints best.</p>

      <label htmlFor="letterhead-address" className="mt-5 block text-sm font-semibold text-gray-900 mb-1">Address</label>
      <input
        id="letterhead-address"
        value={address}
        onChange={(e) => setAddress(e.target.value)}
        maxLength={200}
        placeholder="Street, City, State ZIP"
        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
      />

      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={pending || !dirty}
          className="rounded-lg bg-navy px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
        >
          {pending ? 'Saving…' : done ? 'Saved' : 'Save letterhead'}
        </button>
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
    </div>
  );
}
