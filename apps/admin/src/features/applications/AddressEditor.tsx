'use client';

import { useState } from 'react';
import { US_STATES } from '@wdlc/shared/agent-application/options';
import { isUsPhone, isUsZip, usPhoneDigits } from '@wdlc/shared/validation';
import type { AgentApplication, ApplicationAddress } from '@/features/applications/types';
import { inputCls } from '@/components/ui-admin';

export default function AddressEditor({
  app,
  pending,
  onSave,
  onCancel,
}: {
  app: AgentApplication;
  pending: boolean;
  onSave: (address: ApplicationAddress) => void;
  onCancel: () => void;
}) {
  const [street, setStreet] = useState(app.businessStreet);
  const [city, setCity] = useState(app.businessCity);
  const [stateField, setStateField] = useState(app.businessState ?? '');
  const [zip, setZip] = useState(app.businessZip);
  const [phone, setPhone] = useState((app.businessPhone || '').replace(/^\+1/, ''));
  const [err, setErr] = useState('');

  function submit() {
    setErr('');
    const digits = usPhoneDigits(phone);
    if (!street.trim() || !city.trim() || !stateField || !zip.trim()) {
      setErr('Street, city, state and ZIP are required.');
      return;
    }
    if (!isUsZip(zip.trim())) {
      setErr('Enter a valid U.S. ZIP code.');
      return;
    }
    if (!isUsPhone(digits)) {
      setErr('Enter a valid 10-digit U.S. phone number.');
      return;
    }
    onSave({
      businessStreet: street.trim(),
      businessCountry: 'United States',
      businessState: stateField,
      businessCity: city.trim(),
      businessZip: zip.trim(),
      businessPhone: `+1${digits}`,
    });
  }

  return (
    <div className="rounded-lg border border-navy/20 bg-blue-50/40 p-4">
      <p className="mb-3 text-sm font-semibold text-gray-900">Correct business address</p>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="md:col-span-2 block">
          <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-gray-500">Street address</span>
          <input value={street} onChange={(e) => setStreet(e.target.value)} className={inputCls} placeholder="Business location, not a home address" />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-gray-500">City</span>
          <input value={city} onChange={(e) => setCity(e.target.value)} className={inputCls} />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-gray-500">State</span>
          <select value={stateField} onChange={(e) => setStateField(e.target.value)} className={inputCls}>
            <option value="">Select…</option>
            {US_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-gray-500">ZIP</span>
          <input value={zip} onChange={(e) => setZip(e.target.value)} className={inputCls} />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-gray-500">Phone</span>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} placeholder="(404) 555-0123" />
        </label>
      </div>
      {err && <p className="mt-2 text-xs text-red-600">{err}</p>}
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={submit} disabled={pending} className="rounded-lg bg-navy px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50">
          {pending ? 'Saving…' : 'Save address'}
        </button>
        <button type="button" onClick={onCancel} className="rounded-lg border border-gray-300 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50">
          Cancel
        </button>
      </div>
      <p className="mt-2 text-[11px] text-gray-500">Changes the address on this application{app.ddFile ? ' and its DD file' : ''}. This action is audited.</p>
    </div>
  );
}
