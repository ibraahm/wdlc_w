'use client';

import { useState } from 'react';
import type { AgentApplication } from '@/lib/api';

const US_STATES = [
  'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut',
  'Delaware', 'District of Columbia', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois',
  'Indiana', 'Iowa', 'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts',
  'Michigan', 'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada',
  'New Hampshire', 'New Jersey', 'New Mexico', 'New York', 'North Carolina', 'North Dakota',
  'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania', 'Puerto Rico', 'Rhode Island', 'South Carolina',
  'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington',
  'West Virginia', 'Wisconsin', 'Wyoming',
];

const fieldCls = 'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/30';

// String fields editable here, paired with the AgentApplication key.
const STRING_FIELDS = [
  'firstName', 'lastName', 'company', 'email',
  'businessStreet', 'businessCity', 'businessZip',
  'businessType', 'businessTypeOther', 'productsOffered', 'howFound', 'howFoundOther',
  'preferredLanguage', 'preferredLanguageOther',
  'anticipatedDollarVolume', 'monthlyVolume', 'totalLocations',
  'currentProvider', 'currentProviderOther', 'pastProvider', 'pastProviderOther',
  'declinedExplain', 'comments',
] as const;
const BOOL_FIELDS = ['currentlyProvides', 'providedPast', 'declinedBefore'] as const;

function Field({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <label className={`block ${wide ? 'md:col-span-2' : ''}`}>
      <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-gray-500">{label}</span>
      {children}
    </label>
  );
}

export default function ApplicationDetailsEditor({
  app,
  pending,
  onSave,
  onCancel,
}: {
  app: AgentApplication;
  pending: boolean;
  onSave: (patch: Record<string, unknown>) => void;
  onCancel: () => void;
}) {
  const init = () => {
    const s: Record<string, string> = {};
    for (const k of STRING_FIELDS) s[k] = (app[k] as string | null) ?? '';
    return {
      applicantType: app.applicantType ?? 'BUSINESS',
      businessState: app.businessState ?? '',
      businessPhone: (app.businessPhone || '').replace(/^\+1/, ''),
      ...s,
      currentlyProvides: !!app.currentlyProvides,
      providedPast: !!app.providedPast,
      declinedBefore: !!app.declinedBefore,
    };
  };
  const [f, setF] = useState<Record<string, string | boolean>>(init);
  const [err, setErr] = useState('');
  const set = (k: string, v: string | boolean) => setF((p) => ({ ...p, [k]: v }));
  const str = (k: string) => (f[k] as string) ?? '';

  function submit() {
    setErr('');
    const digits = (f.businessPhone as string).replace(/\D/g, '').replace(/^1/, '');
    // Required fields.
    if (!str('firstName').trim() || !str('lastName').trim() || !str('email').trim()) {
      setErr('First name, last name and email are required.');
      return;
    }
    if (!str('businessStreet').trim() || !str('businessCity').trim() || !f.businessState || !str('businessZip').trim()) {
      setErr('Street, city, state and ZIP are required.');
      return;
    }
    if (!/.+@.+\..+/.test(str('email').trim())) {
      setErr('Enter a valid email address.');
      return;
    }
    if (!/^\d{5}(?:-\d{4})?$/.test(str('businessZip').trim())) {
      setErr('Enter a valid U.S. ZIP code.');
      return;
    }
    if (!/^[2-9]\d{2}[2-9]\d{6}$/.test(digits)) {
      setErr('Enter a valid 10-digit U.S. phone number.');
      return;
    }

    // Build a patch of only what changed (so unrelated legacy values aren't re-validated).
    const patch: Record<string, unknown> = {};
    const addStr = (k: string, value: string, original: string | null | undefined) => {
      const v = value.trim();
      if (v !== (original ?? '')) patch[k] = v;
    };
    for (const k of STRING_FIELDS) addStr(k, str(k), app[k] as string | null);
    if (f.applicantType !== (app.applicantType ?? 'BUSINESS')) patch.applicantType = f.applicantType;
    if (f.businessState !== (app.businessState ?? '')) patch.businessState = f.businessState;
    const phone = `+1${digits}`;
    if (phone !== (app.businessPhone ?? '')) patch.businessPhone = phone;
    patch.businessCountry = 'United States';
    for (const k of BOOL_FIELDS) if (!!f[k] !== !!app[k]) patch[k] = !!f[k];

    // businessCountry always set above only to satisfy consistency; drop if it matches.
    if ((app.businessCountry ?? '') === 'United States') delete patch.businessCountry;

    if (Object.keys(patch).length === 0) { onCancel(); return; }
    onSave(patch);
  }

  return (
    <div className="rounded-lg border border-navy/20 bg-blue-50/40 p-4">
      <p className="mb-3 text-sm font-semibold text-gray-900">Edit application details</p>

      <p className="mb-2 mt-1 text-[11px] font-bold uppercase tracking-wide text-navy/70">Applicant</p>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Applicant type">
          <select value={str('applicantType')} onChange={(e) => set('applicantType', e.target.value)} className={fieldCls}>
            <option value="BUSINESS">Business</option>
            <option value="INDIVIDUAL">Individual</option>
          </select>
        </Field>
        <Field label="Company / legal name">
          <input value={str('company')} onChange={(e) => set('company', e.target.value)} className={fieldCls} />
        </Field>
        <Field label="First name">
          <input value={str('firstName')} onChange={(e) => set('firstName', e.target.value)} className={fieldCls} />
        </Field>
        <Field label="Last name">
          <input value={str('lastName')} onChange={(e) => set('lastName', e.target.value)} className={fieldCls} />
        </Field>
        <Field label="Email">
          <input type="email" value={str('email')} onChange={(e) => set('email', e.target.value)} className={fieldCls} />
        </Field>
        <Field label="Preferred language">
          <input value={str('preferredLanguage')} onChange={(e) => set('preferredLanguage', e.target.value)} className={fieldCls} />
        </Field>
      </div>

      <p className="mb-2 mt-4 text-[11px] font-bold uppercase tracking-wide text-navy/70">Business location</p>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Street address" wide>
          <input value={str('businessStreet')} onChange={(e) => set('businessStreet', e.target.value)} className={fieldCls} placeholder="Business location, not a home address" />
        </Field>
        <Field label="City">
          <input value={str('businessCity')} onChange={(e) => set('businessCity', e.target.value)} className={fieldCls} />
        </Field>
        <Field label="State">
          <select value={str('businessState')} onChange={(e) => set('businessState', e.target.value)} className={fieldCls}>
            <option value="">Select…</option>
            {US_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="ZIP">
          <input value={str('businessZip')} onChange={(e) => set('businessZip', e.target.value)} className={fieldCls} />
        </Field>
        <Field label="Phone">
          <input value={str('businessPhone')} onChange={(e) => set('businessPhone', e.target.value)} className={fieldCls} placeholder="(404) 555-0123" />
        </Field>
      </div>

      <p className="mb-2 mt-4 text-[11px] font-bold uppercase tracking-wide text-navy/70">Business profile &amp; operations</p>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Business type">
          <input value={str('businessType')} onChange={(e) => set('businessType', e.target.value)} className={fieldCls} />
        </Field>
        <Field label="Business type (other)">
          <input value={str('businessTypeOther')} onChange={(e) => set('businessTypeOther', e.target.value)} className={fieldCls} />
        </Field>
        <Field label="Products to offer">
          <input value={str('productsOffered')} onChange={(e) => set('productsOffered', e.target.value)} className={fieldCls} />
        </Field>
        <Field label="Anticipated monthly volume (USD)">
          <input value={str('anticipatedDollarVolume')} onChange={(e) => set('anticipatedDollarVolume', e.target.value)} className={fieldCls} />
        </Field>
        <Field label="Total locations">
          <input value={str('totalLocations')} onChange={(e) => set('totalLocations', e.target.value)} className={fieldCls} />
        </Field>
        <Field label="How they found us">
          <input value={str('howFound')} onChange={(e) => set('howFound', e.target.value)} className={fieldCls} />
        </Field>
      </div>

      <p className="mb-2 mt-4 text-[11px] font-bold uppercase tracking-wide text-navy/70">Money-services history</p>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Currently provides money services">
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={!!f.currentlyProvides} onChange={(e) => set('currentlyProvides', e.target.checked)} className="h-4 w-4 rounded border-gray-300" />
            Yes
          </label>
        </Field>
        <Field label="Current provider">
          <input value={str('currentProvider')} onChange={(e) => set('currentProvider', e.target.value)} className={fieldCls} />
        </Field>
        <Field label="Provided in the past">
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={!!f.providedPast} onChange={(e) => set('providedPast', e.target.checked)} className="h-4 w-4 rounded border-gray-300" />
            Yes
          </label>
        </Field>
        <Field label="Past provider">
          <input value={str('pastProvider')} onChange={(e) => set('pastProvider', e.target.value)} className={fieldCls} />
        </Field>
        <Field label="Previously declined by a provider">
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={!!f.declinedBefore} onChange={(e) => set('declinedBefore', e.target.checked)} className="h-4 w-4 rounded border-gray-300" />
            Yes
          </label>
        </Field>
        <Field label="Decline explanation">
          <input value={str('declinedExplain')} onChange={(e) => set('declinedExplain', e.target.value)} className={fieldCls} />
        </Field>
      </div>

      <div className="mt-4">
        <Field label="Additional comments" wide>
          <textarea value={str('comments')} onChange={(e) => set('comments', e.target.value)} rows={2} className={fieldCls} />
        </Field>
      </div>

      {err && <p className="mt-3 text-xs text-red-600">{err}</p>}
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={submit} disabled={pending} className="rounded-lg bg-navy px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50">
          {pending ? 'Saving…' : 'Save changes'}
        </button>
        <button type="button" onClick={onCancel} className="rounded-lg border border-gray-300 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50">
          Cancel
        </button>
      </div>
      <p className="mt-2 text-[11px] text-gray-500">Edits the applicant-provided data{app.ddFile ? ' (the DD file reads from here)' : ''}. The signature record is not changed. This action is audited.</p>
    </div>
  );
}
