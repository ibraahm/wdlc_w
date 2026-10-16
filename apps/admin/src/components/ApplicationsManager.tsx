'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import type { AgentApplication, ApplicantFields, ApplicationAddress } from '@/lib/api';
import {
  setApplicationStatusAction,
  deleteApplicationAction,
  archiveApplicationAction,
  unarchiveApplicationAction,
  forceDeleteApplicationAction,
  updateApplicationAddressAction,
  updateApplicationDetailsAction,
  updateApplicantAction,
  sendApplicationDocuSignAction,
  bulkArchiveApplicationsAction,
  bulkUnarchiveApplicationsAction,
} from '@/lib/actions';
import { useToast, useConfirm } from '@/components/ui/Feedback';
import { EmptyState } from './ui-admin';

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

const STATUSES = ['NEW', 'REVIEWING', 'APPROVED', 'REJECTED'] as const;

// Mirrors the public form's selections (backend enforces the same allowlist).
// Legacy applications predate these fields; the defaults shown are what the
// form now pre-selects, and admins can set the real value during review.
const DOLLAR_VOLUMES = ['$0 - $50,000', '$50,000 - $100,000', '$100,000 - $250,000', '$250,000 - $500,000', '$500,000 - $1,000,000', 'Over $1,000,000'];
const DEFAULT_DOLLAR_VOLUME = '$100,000 - $250,000';
const LOCATION_COUNTS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10+'];
const DEFAULT_LOCATIONS = '1';
const BUSINESS_TYPES = ['Check Casher', 'Convenience Store', 'Ethnic Grocery', 'Grocery', 'Liquor Store', 'Multi Service', 'Pharmacy', 'Port', 'Other', 'Biller (Receiving Payments)'];
// Mirrored from the public form (agent-application-utils.ts) so corrections stay within its answers.
const HOW_FOUND = ['Advertisement in newspaper / publication', 'Social media (eg Facebook)', 'Word of mouth', 'World Direct Link sales representative', 'World Direct Link website', 'Other'];
const PRODUCTS = ['Money Transmission'];
const LANGUAGES = ['English', 'Spanish', 'French', 'Arabic', 'Somali', 'Amharic', 'Other'];

function statusClasses(status: string): string {
  switch (status) {
    case 'APPROVED': return 'bg-green-100 text-green-800 border-green-200';
    case 'REVIEWING': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    case 'REJECTED': return 'bg-red-100 text-red-800 border-red-200';
    default: return 'bg-blue-100 text-blue-800 border-blue-200';
  }
}

function fullName(a: AgentApplication) {
  return `${a.firstName} ${a.lastName}`.trim();
}

function businessName(a: AgentApplication) {
  return a.company?.trim() || fullName(a);
}

function addressLine(a: AgentApplication) {
  return [
    a.businessStreet,
    [a.businessCity, a.businessState, a.businessZip].filter(Boolean).join(', '),
    a.businessCountry,
  ].filter(Boolean).join(' - ');
}

function choice(value?: string | null, other?: string | null) {
  return value === 'Other' ? other : value;
}

function yesNo(value: boolean, detail?: string | null) {
  if (!value) return 'No';
  return detail ? `Yes - ${detail}` : 'Yes';
}

function formatDateTime(value?: string | null) {
  return value ? new Date(value).toLocaleString() : null;
}

function signatureLine(a: AgentApplication) {
  if (!a.signatureName) return null;
  return [a.signatureName, a.signatureTitle].filter(Boolean).join(' - ');
}

function completeness(a: AgentApplication) {
  const required = [
    a.firstName,
    a.lastName,
    a.businessStreet,
    a.businessCountry,
    a.businessCity,
    a.businessZip,
    a.businessPhone,
    a.email,
    a.productsOffered,
    a.signatureName,
    a.signatureConsent ? 'accepted' : '',
  ];
  const complete = required.filter((item) => !!String(item ?? '').trim()).length;
  return Math.round((complete / required.length) * 100);
}

function reviewFlags(a: AgentApplication) {
  const flags: string[] = [];
  if (a.status === 'NEW') flags.push('Needs triage');
  if (a.declinedBefore) flags.push('Prior decline');
  if (a.currentlyProvides) flags.push('Existing provider');
  if (a.providedPast) flags.push('Prior provider history');
  const locations = Number.parseInt(a.totalLocations ?? '', 10);
  if (Number.isFinite(locations) && locations > 1) flags.push(`${locations} locations`);
  if (a.applicantType !== 'INDIVIDUAL' && !a.company?.trim()) flags.push('Company missing');
  return flags;
}

function Detail({ label, value }: { label: string; value?: string | null }) {
  const clean = typeof value === 'string' ? value.trim() : value;
  if (!clean) return null;
  return (
    <div className="rounded-lg border border-gray-200 bg-white px-3 py-2">
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">{label}</dt>
      <dd className="mt-1 text-sm text-gray-800 whitespace-pre-wrap">{clean}</dd>
    </div>
  );
}

// Volume & locations: shows the stored value, or the current default marked
// as such for legacy applications, with an inline editor for managers.
function VolumeLocationsDetail({ a, canEdit }: { a: AgentApplication; canEdit: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [vol, setVol] = useState(DOLLAR_VOLUMES.includes(a.anticipatedDollarVolume ?? '') ? a.anticipatedDollarVolume! : DEFAULT_DOLLAR_VOLUME);
  const [loc, setLoc] = useState(LOCATION_COUNTS.includes(a.totalLocations ?? '') ? a.totalLocations! : DEFAULT_LOCATIONS);
  const [pending, start] = useTransition();

  const storedVol = a.anticipatedDollarVolume || a.monthlyVolume;
  const display = (stored: string | null | undefined, fallback: string) =>
    stored ? (
      <dd className="mt-1 text-sm text-gray-800">{stored}</dd>
    ) : (
      <dd className="mt-1 text-sm text-gray-500">
        {fallback} <span className="text-[11px] italic text-gray-400">(default - not provided by applicant)</span>
      </dd>
    );

  function save() {
    start(async () => {
      const res = await updateApplicationDetailsAction(a.id, { anticipatedDollarVolume: vol, totalLocations: loc });
      if (res.ok) { toast('Volume & locations updated', 'success'); setEditing(false); router.refresh(); }
      else toast(res.error ?? 'Update failed', 'error');
    });
  }

  if (editing) {
    return (
      <div className="rounded-lg border border-navy/20 bg-blue-50/40 px-3 py-2 sm:col-span-2">
        <dt className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">Anticipated volume &amp; locations</dt>
        <dd className="mt-2 flex flex-wrap items-center gap-2">
          <select value={vol} onChange={(e) => setVol(e.target.value)} className="rounded-lg border border-gray-300 px-2 py-1.5 text-xs">
            {DOLLAR_VOLUMES.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
          <select value={loc} onChange={(e) => setLoc(e.target.value)} className="rounded-lg border border-gray-300 px-2 py-1.5 text-xs">
            {LOCATION_COUNTS.map((n) => <option key={n} value={n}>{n} location{n === '1' ? '' : 's'}</option>)}
          </select>
          <button type="button" onClick={save} disabled={pending} className="rounded-lg bg-navy px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">
            {pending ? 'Saving…' : 'Save'}
          </button>
          <button type="button" onClick={() => setEditing(false)} className="text-xs text-gray-500 hover:underline">Cancel</button>
        </dd>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-lg border border-gray-200 bg-white px-3 py-2">
        <dt className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Anticipated monthly volume (USD)</dt>
        {display(storedVol, DEFAULT_DOLLAR_VOLUME)}
        {canEdit && (
          <button type="button" onClick={() => setEditing(true)} className="mt-1 text-[11px] font-semibold text-navy hover:underline">Edit</button>
        )}
      </div>
      <div className="rounded-lg border border-gray-200 bg-white px-3 py-2">
        <dt className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Total locations</dt>
        {display(a.totalLocations, DEFAULT_LOCATIONS)}
        {canEdit && (
          <button type="button" onClick={() => setEditing(true)} className="mt-1 text-[11px] font-semibold text-navy hover:underline">Edit</button>
        )}
      </div>
    </>
  );
}

// Additional comments: read-only by default, inline textarea editor for managers.
function EditableComments({ a, canEdit }: { a: AgentApplication; canEdit: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(a.comments ?? '');
  const [pending, start] = useTransition();

  function save() {
    start(async () => {
      const res = await updateApplicationDetailsAction(a.id, { comments: text });
      if (res.ok) { toast('Comments updated', 'success'); setEditing(false); router.refresh(); }
      else toast(res.error ?? 'Update failed', 'error');
    });
  }

  if (editing) {
    return (
      <div>
        <dt className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">Additional comments</dt>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          maxLength={2000}
          placeholder="Add a note about this applicant…"
          className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/30"
        />
        <div className="mt-2 flex items-center gap-2">
          <button type="button" onClick={save} disabled={pending} className="rounded-lg bg-navy px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">
            {pending ? 'Saving…' : 'Save'}
          </button>
          <button type="button" onClick={() => { setText(a.comments ?? ''); setEditing(false); }} className="text-xs text-gray-500 hover:underline">Cancel</button>
          <span className="ml-auto text-[11px] text-gray-400">{text.length}/2000</span>
        </div>
      </div>
    );
  }

  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Comments</dt>
      <dd className="mt-1 whitespace-pre-wrap text-sm text-gray-800">
        {a.comments || <span className="italic text-gray-400">None</span>}
      </dd>
      {canEdit && (
        <button type="button" onClick={() => setEditing(true)} className="mt-1 text-[11px] font-semibold text-navy hover:underline">Edit</button>
      )}
    </div>
  );
}

function CountCard({ label, value, active, onClick }: {
  label: string;
  value: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-xl border px-4 py-3 text-left transition-colors ${
        active ? 'border-navy bg-navy text-white' : 'border-gray-200 bg-white text-gray-700 hover:border-navy/40'
      }`}
    >
      <span className="block text-2xl font-bold">{value}</span>
      <span className={`text-xs ${active ? 'text-white/75' : 'text-gray-400'}`}>{label}</span>
    </button>
  );
}

// Corrects the applicant's answers. The signature block and submission
// metadata are not editable - they are the attested record. Only fields that
// actually changed are sent, so the audit log shows real corrections.
function phoneDigits(e164: string | null | undefined): string {
  return (e164 ?? '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
}
function formatPhone(digits: string): string {
  const d = digits.slice(0, 10);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}

function ApplicantEditor({
  app,
  pending,
  onSave,
  onCancel,
}: {
  app: AgentApplication;
  pending: boolean;
  onSave: (fields: ApplicantFields) => void;
  onCancel: () => void;
}) {
  const [applicantType, setApplicantType] = useState(app.applicantType ?? 'BUSINESS');
  const [firstName, setFirstName] = useState(app.firstName);
  const [lastName, setLastName] = useState(app.lastName);
  const [company, setCompany] = useState(app.company ?? '');
  const [email, setEmail] = useState(app.email);
  const [phone, setPhone] = useState(phoneDigits(app.businessPhone));
  const [businessType, setBusinessType] = useState(app.businessType ?? '');
  const [businessTypeOther, setBusinessTypeOther] = useState(app.businessTypeOther ?? '');
  const [howFound, setHowFound] = useState(app.howFound ?? '');
  const [howFoundOther, setHowFoundOther] = useState(app.howFoundOther ?? '');
  const [productsOffered, setProductsOffered] = useState(app.productsOffered ?? '');
  const [language, setLanguage] = useState(app.preferredLanguage ?? '');
  const [languageOther, setLanguageOther] = useState(app.preferredLanguageOther ?? '');
  const [monthlyVolume, setMonthlyVolume] = useState(app.monthlyVolume ?? '');
  const [currentlyProvides, setCurrentlyProvides] = useState(app.currentlyProvides);
  const [currentProvider, setCurrentProvider] = useState(app.currentProvider ?? '');
  const [providedPast, setProvidedPast] = useState(app.providedPast);
  const [pastProvider, setPastProvider] = useState(app.pastProvider ?? '');
  const [declinedBefore, setDeclinedBefore] = useState(app.declinedBefore);
  const [declinedExplain, setDeclinedExplain] = useState(app.declinedExplain ?? '');
  const [err, setErr] = useState('');

  const fieldCls = 'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/30';
  const labelCls = 'mb-1 block text-[11px] font-semibold uppercase tracking-wide text-gray-500';
  const groupCls = 'mt-4 mb-2 border-t border-gray-200 pt-3 text-xs font-semibold text-gray-700';

  function submit() {
    setErr('');
    if (!firstName.trim() || !lastName.trim()) { setErr('First and last name are required.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setErr('Enter a valid email address.'); return; }
    if (!/^[2-9]\d{2}[2-9]\d{6}$/.test(phone)) { setErr('Enter a valid 10-digit U.S. business phone.'); return; }
    if (currentlyProvides && !currentProvider.trim()) { setErr('Enter the current money transfer provider.'); return; }
    if (providedPast && !pastProvider.trim()) { setErr('Enter the past money transfer provider.'); return; }
    if (declinedBefore && !declinedExplain.trim()) { setErr('Briefly explain the decline or cancellation.'); return; }
    if (language === 'Other' && !languageOther.trim()) { setErr('Name the preferred language.'); return; }

    // Send only what changed (paired "Other"/follow-up text rides with its field).
    const out: ApplicantFields = {};
    const changed = (a: unknown, b: unknown) => (a ?? '') !== (b ?? '');
    if (applicantType !== (app.applicantType ?? 'BUSINESS')) out.applicantType = applicantType;
    if (firstName.trim() !== app.firstName) out.firstName = firstName.trim();
    if (lastName.trim() !== app.lastName) out.lastName = lastName.trim();
    if (changed(company.trim(), app.company)) out.company = company.trim();
    if (email.trim() !== app.email) out.email = email.trim();
    if (phone !== phoneDigits(app.businessPhone)) out.businessPhone = `+1${phone}`;
    if (businessType && (businessType !== (app.businessType ?? '') || (businessType === 'Other' && changed(businessTypeOther.trim(), app.businessTypeOther)))) {
      out.businessType = businessType;
      out.businessTypeOther = businessType === 'Other' ? businessTypeOther.trim() : '';
    }
    if (howFound && (howFound !== (app.howFound ?? '') || (howFound === 'Other' && changed(howFoundOther.trim(), app.howFoundOther)))) {
      out.howFound = howFound;
      out.howFoundOther = howFound === 'Other' ? howFoundOther.trim() : '';
    }
    if (productsOffered && productsOffered !== (app.productsOffered ?? '')) out.productsOffered = productsOffered;
    if (language && (language !== (app.preferredLanguage ?? '') || (language === 'Other' && changed(languageOther.trim(), app.preferredLanguageOther)))) {
      out.preferredLanguage = language;
      out.preferredLanguageOther = language === 'Other' ? languageOther.trim() : '';
    }
    if (changed(monthlyVolume.trim(), app.monthlyVolume)) out.monthlyVolume = monthlyVolume.trim();
    if (currentlyProvides !== app.currentlyProvides || (currentlyProvides && changed(currentProvider.trim(), app.currentProvider))) {
      out.currentlyProvides = currentlyProvides;
      if (currentlyProvides) out.currentProvider = currentProvider.trim();
    }
    if (providedPast !== app.providedPast || (providedPast && changed(pastProvider.trim(), app.pastProvider))) {
      out.providedPast = providedPast;
      if (providedPast) out.pastProvider = pastProvider.trim();
    }
    if (declinedBefore !== app.declinedBefore || (declinedBefore && changed(declinedExplain.trim(), app.declinedExplain))) {
      out.declinedBefore = declinedBefore;
      if (declinedBefore) out.declinedExplain = declinedExplain.trim();
    }
    if (Object.keys(out).length === 0) { setErr('Nothing has changed.'); return; }
    onSave(out);
  }

  const yesNo = (value: boolean, set: (v: boolean) => void, label: string) => (
    <label className="block">
      <span className={labelCls}>{label}</span>
      <select value={value ? 'yes' : 'no'} onChange={(e) => set(e.target.value === 'yes')} className={fieldCls}>
        <option value="no">No</option>
        <option value="yes">Yes</option>
      </select>
    </label>
  );

  return (
    <div>
      <p className="mb-1 text-sm font-semibold text-gray-900">Edit applicant</p>
      <p className="mb-3 text-xs text-gray-500">
        Corrections are audited with before/after values. The electronic signature, consent, and submission details cannot be changed.
        {app.ddFile ? ' If the DD file was named after this applicant, its name follows the correction.' : ''}
      </p>
      {err && <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{err}</div>}

      <div className="grid gap-3 md:grid-cols-2">
        <label className="block">
          <span className={labelCls}>Applying as</span>
          <select value={applicantType} onChange={(e) => setApplicantType(e.target.value)} className={fieldCls}>
            <option value="BUSINESS">Business</option>
            <option value="INDIVIDUAL">Individual</option>
          </select>
        </label>
        <label className="block">
          <span className={labelCls}>Company / business name</span>
          <input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Leave empty for individual applicants" className={fieldCls} />
        </label>
        <label className="block">
          <span className={labelCls}>First name</span>
          <input value={firstName} onChange={(e) => setFirstName(e.target.value)} className={fieldCls} />
        </label>
        <label className="block">
          <span className={labelCls}>Last name</span>
          <input value={lastName} onChange={(e) => setLastName(e.target.value)} className={fieldCls} />
        </label>
        <label className="block">
          <span className={labelCls}>Email</span>
          <input value={email} onChange={(e) => setEmail(e.target.value)} className={fieldCls} />
        </label>
        <label className="block">
          <span className={labelCls}>Business phone</span>
          <input
            value={formatPhone(phone)}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').replace(/^1(?=\d{10})/, '').slice(0, 10))}
            inputMode="tel"
            placeholder="(404) 555-1234"
            className={fieldCls}
          />
        </label>
        <label className="block">
          <span className={labelCls}>Business type</span>
          <select value={businessType} onChange={(e) => setBusinessType(e.target.value)} className={fieldCls}>
            <option value="">Keep unchanged</option>
            {BUSINESS_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        {businessType === 'Other' && (
          <label className="block">
            <span className={labelCls}>Other business type</span>
            <input value={businessTypeOther} onChange={(e) => setBusinessTypeOther(e.target.value)} className={fieldCls} />
          </label>
        )}
      </div>

      <p className={groupCls}>Background</p>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="block">
          <span className={labelCls}>How they heard about us</span>
          <select value={howFound} onChange={(e) => setHowFound(e.target.value)} className={fieldCls}>
            <option value="">Keep unchanged</option>
            {HOW_FOUND.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        {howFound === 'Other' && (
          <label className="block">
            <span className={labelCls}>Other source</span>
            <input value={howFoundOther} onChange={(e) => setHowFoundOther(e.target.value)} className={fieldCls} />
          </label>
        )}
        <label className="block">
          <span className={labelCls}>Products offered</span>
          <select value={productsOffered} onChange={(e) => setProductsOffered(e.target.value)} className={fieldCls}>
            <option value="">Keep unchanged</option>
            {PRODUCTS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <label className="block">
          <span className={labelCls}>Preferred language</span>
          <select value={language} onChange={(e) => setLanguage(e.target.value)} className={fieldCls}>
            <option value="">Keep unchanged</option>
            {LANGUAGES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        {language === 'Other' && (
          <label className="block">
            <span className={labelCls}>Other language</span>
            <input value={languageOther} onChange={(e) => setLanguageOther(e.target.value)} className={fieldCls} />
          </label>
        )}
        <label className="block">
          <span className={labelCls}>Monthly transaction volume</span>
          <input value={monthlyVolume} onChange={(e) => setMonthlyVolume(e.target.value)} className={fieldCls} />
        </label>
      </div>

      <p className={groupCls}>Money transfer history</p>
      <div className="grid gap-3 md:grid-cols-2">
        {yesNo(currentlyProvides, setCurrentlyProvides, 'Currently offers money transfer')}
        {currentlyProvides ? (
          <label className="block">
            <span className={labelCls}>Current provider</span>
            <input value={currentProvider} onChange={(e) => setCurrentProvider(e.target.value)} className={fieldCls} />
          </label>
        ) : <div className="hidden md:block" />}
        {yesNo(providedPast, setProvidedPast, 'Offered money transfer in the past')}
        {providedPast ? (
          <label className="block">
            <span className={labelCls}>Past provider</span>
            <input value={pastProvider} onChange={(e) => setPastProvider(e.target.value)} className={fieldCls} />
          </label>
        ) : <div className="hidden md:block" />}
        {yesNo(declinedBefore, setDeclinedBefore, 'Previously declined or cancelled')}
        {declinedBefore && (
          <label className="block md:col-span-2">
            <span className={labelCls}>Explanation</span>
            <textarea value={declinedExplain} onChange={(e) => setDeclinedExplain(e.target.value)} rows={2} className={fieldCls} />
          </label>
        )}
      </div>

      <div className="mt-4 flex gap-2">
        <button type="button" onClick={submit} disabled={pending} className="rounded-lg bg-navy px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50">
          {pending ? 'Saving…' : 'Save applicant'}
        </button>
        <button type="button" onClick={onCancel} className="rounded-lg border border-gray-300 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50">Cancel</button>
      </div>
    </div>
  );
}

function AddressEditor({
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

  const fieldCls = 'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/30';

  function submit() {
    setErr('');
    const digits = phone.replace(/\D/g, '').replace(/^1/, '');
    if (!street.trim() || !city.trim() || !stateField || !zip.trim()) {
      setErr('Street, city, state and ZIP are required.');
      return;
    }
    if (!/^\d{5}(?:-\d{4})?$/.test(zip.trim())) {
      setErr('Enter a valid U.S. ZIP code.');
      return;
    }
    if (!/^[2-9]\d{2}[2-9]\d{6}$/.test(digits)) {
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
          <input value={street} onChange={(e) => setStreet(e.target.value)} className={fieldCls} placeholder="Business location, not a home address" />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-gray-500">City</span>
          <input value={city} onChange={(e) => setCity(e.target.value)} className={fieldCls} />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-gray-500">State</span>
          <select value={stateField} onChange={(e) => setStateField(e.target.value)} className={fieldCls}>
            <option value="">Select…</option>
            {US_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-gray-500">ZIP</span>
          <input value={zip} onChange={(e) => setZip(e.target.value)} className={fieldCls} />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-gray-500">Phone</span>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} className={fieldCls} placeholder="(404) 555-0123" />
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

function DocuSignPanel({ app, onClose }: { app: AgentApplication; onClose: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [subject, setSubject] = useState('World Direct Link - documents for your signature');
  const [signerName, setSignerName] = useState(`${app.firstName} ${app.lastName}`.trim());
  const [signerEmail, setSignerEmail] = useState(app.email);
  const [cc, setCc] = useState('');
  const [anchor, setAnchor] = useState('Signature:');
  const [pending, setPending] = useState(false);
  const [err, setErr] = useState('');
  const [envelopeId, setEnvelopeId] = useState('');

  const fieldCls = 'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/30';

  async function send() {
    setErr('');
    setEnvelopeId('');
    if (!file) { setErr('Choose a PDF to send.'); return; }
    if (!signerEmail.trim()) { setErr('A signer email is required.'); return; }
    const form = new FormData();
    form.append('file', file);
    form.append('emailSubject', subject);
    form.append('signerName', signerName);
    form.append('signerEmail', signerEmail.trim());
    form.append('cc', cc.trim());
    form.append('anchorString', anchor.trim());
    setPending(true);
    const res = await sendApplicationDocuSignAction(app.id, form);
    setPending(false);
    if (res.ok) setEnvelopeId(res.envelopeId ?? 'sent');
    else setErr(res.error ?? 'Send failed');
  }

  if (envelopeId) {
    return (
      <div className="rounded-lg border border-green-200 bg-green-50 p-4">
        <p className="text-sm font-semibold text-green-800">Sent for e-signature ✓</p>
        <p className="mt-1 text-xs text-green-700">Envelope ID: <code>{envelopeId}</code>. {signerEmail} will receive the DocuSign request.</p>
        <button type="button" onClick={onClose} className="mt-3 rounded-lg border border-gray-300 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50">Close</button>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-navy/20 bg-blue-50/40 p-4">
      <p className="mb-1 text-sm font-semibold text-gray-900">Send a document for e-signature (DocuSign)</p>
      <p className="mb-3 text-xs text-gray-500">Upload a prefilled PDF (e.g. the Authorized Agent Agreement or Agent Application). It is sent straight to DocuSign - nothing is stored here.</p>
      <div className="space-y-3">
        <input
          type="file"
          accept="application/pdf,.pdf"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="block w-full text-sm"
        />
        <label className="block">
          <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-gray-500">Email subject</span>
          <input value={subject} onChange={(e) => setSubject(e.target.value)} className={fieldCls} />
        </label>
        <div className="grid gap-3 md:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-gray-500">Signer name</span>
            <input value={signerName} onChange={(e) => setSignerName(e.target.value)} className={fieldCls} />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-gray-500">Signer email</span>
            <input value={signerEmail} onChange={(e) => setSignerEmail(e.target.value)} className={fieldCls} />
          </label>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-gray-500">CC emails (comma-separated, optional)</span>
            <input value={cc} onChange={(e) => setCc(e.target.value)} placeholder="compliance@worlddirectlink.com" className={fieldCls} />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-gray-500">Signature anchor text</span>
            <input value={anchor} onChange={(e) => setAnchor(e.target.value)} placeholder="Signature:" className={fieldCls} />
            <span className="mt-1 block text-[11px] text-gray-400">Where in the PDF to place the sign/date tabs.</span>
          </label>
        </div>
      </div>
      {err && <p className="mt-2 text-xs text-red-600">{err}</p>}
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={send} disabled={pending} className="rounded-lg bg-navy px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50">
          {pending ? 'Sending…' : 'Send via DocuSign'}
        </button>
        <button type="button" onClick={onClose} className="rounded-lg border border-gray-300 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50">Cancel</button>
      </div>
    </div>
  );
}

export default function ApplicationsManager({
  applications,
  archivedApplications,
  canApprove,
  canManage,
  canHardDelete,
  docuSignAvailable,
  initialExpandedId,
  viewArchived,
}: {
  applications: AgentApplication[];
  archivedApplications: AgentApplication[];
  canApprove: boolean;
  canManage: boolean;
  canHardDelete: boolean;
  docuSignAvailable: boolean;
  initialExpandedId?: string;
  // Server-driven: archived records are only fetched when ?view=archived is
  // set, so the (rarely used) archive doesn't weigh down every page load.
  viewArchived: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const confirmDialog = useConfirm();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState<string | null>(initialExpandedId ?? null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | typeof STATUSES[number]>('ALL');
  const [query, setQuery] = useState('');
  const [awaitingDdOnly, setAwaitingDdOnly] = useState(false);
  const [editingAddress, setEditingAddress] = useState<string | null>(null);
  const [editingApplicant, setEditingApplicant] = useState<string | null>(null);
  const [signingId, setSigningId] = useState<string | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());

  // Switching views navigates (the archived list is server-fetched on demand).
  function setViewArchived(archived: boolean) {
    if (archived === viewArchived) return;
    router.push(archived ? '/applications?view=archived' : '/applications');
  }

  const counts = useMemo(() => {
    const next: Record<string, number> = { ALL: applications.length, NEW: 0, REVIEWING: 0, APPROVED: 0, REJECTED: 0 };
    for (const app of applications) next[app.status] = (next[app.status] ?? 0) + 1;
    return next;
  }, [applications]);

  // Approved leads that don't yet have a DD file opened - the onboarding gap.
  const awaitingDdCount = useMemo(
    () => applications.filter((a) => a.status === 'APPROVED' && !a.ddFile).length,
    [applications],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const source = viewArchived ? archivedApplications : applications;
    return source.filter((app) => {
      if (!viewArchived) {
        if (statusFilter !== 'ALL' && app.status !== statusFilter) return false;
        if (awaitingDdOnly && !(app.status === 'APPROVED' && !app.ddFile)) return false;
      }
      if (!q) return true;
      return [
        fullName(app),
        app.company,
        app.email,
        app.businessPhone,
        addressLine(app),
        app.productsOffered,
      ].filter(Boolean).join(' ').toLowerCase().includes(q);
    });
  }, [applications, archivedApplications, query, statusFilter, awaitingDdOnly, viewArchived]);

  function changeStatus(id: string, status: string) {
    setError('');
    startTransition(async () => {
      const res = await setApplicationStatusAction(id, status);
      if (!res.ok) setError(res.error ?? 'Update failed');
      else router.refresh();
    });
  }

  async function remove(a: AgentApplication) {
    if (a.status === 'APPROVED' || a.ddFile) {
      toast('Approved or DD-linked applications are locked. Archive it, or use permanent delete (no evidence only).', 'error');
      return;
    }
    if (!(await confirmDialog({ title: 'Delete application', message: `Delete the unapproved application for ${businessName(a)}? This keeps audit history but removes the lead from review.`, danger: true, confirmLabel: 'Delete' }))) return;
    setError('');
    startTransition(async () => {
      const res = await deleteApplicationAction(a.id);
      if (res.ok) { toast('Application deleted', 'success'); router.refresh(); } else { setError(res.error ?? 'Delete failed'); toast(res.error ?? 'Delete failed', 'error'); }
    });
  }

  async function archive(a: AgentApplication) {
    if (!(await confirmDialog({ title: 'Archive application', message: `Hide ${businessName(a)} from the active queue${a.ddFile ? ' (with its DD file)' : ''}? It's kept on record and can be restored later.`, confirmLabel: 'Archive' }))) return;
    setError('');
    startTransition(async () => {
      const res = await archiveApplicationAction(a.id);
      if (res.ok) { toast('Application archived', 'success'); router.refresh(); } else { setError(res.error ?? 'Archive failed'); toast(res.error ?? 'Archive failed', 'error'); }
    });
  }

  function unarchive(a: AgentApplication) {
    setError('');
    startTransition(async () => {
      const res = await unarchiveApplicationAction(a.id);
      if (res.ok) { toast('Application restored', 'success'); router.refresh(); } else { setError(res.error ?? 'Restore failed'); toast(res.error ?? 'Restore failed', 'error'); }
    });
  }

  async function forceDelete(a: AgentApplication) {
    if (!(await confirmDialog({ title: 'Permanently delete', message: `Permanently delete ${businessName(a)}${a.ddFile ? ', its DD file and any collected documents' : ''}? This cannot be undone. Consider Archive to keep the record.`, danger: true, confirmLabel: 'Delete forever' }))) return;
    setError('');
    startTransition(async () => {
      const res = await forceDeleteApplicationAction(a.id);
      if (res.ok) { toast('Application permanently deleted', 'success'); router.refresh(); } else { setError(res.error ?? 'Delete failed'); toast(res.error ?? 'Delete failed', 'error'); }
    });
  }

  function saveAddress(id: string, address: ApplicationAddress) {
    setError('');
    startTransition(async () => {
      const res = await updateApplicationAddressAction(id, address);
      if (res.ok) { toast('Address updated', 'success'); setEditingAddress(null); router.refresh(); } else { setError(res.error ?? 'Update failed'); toast(res.error ?? 'Update failed', 'error'); }
    });
  }

  function saveApplicant(id: string, fields: ApplicantFields) {
    setError('');
    startTransition(async () => {
      const res = await updateApplicantAction(id, fields);
      if (res.ok) { toast('Applicant updated', 'success'); setEditingApplicant(null); router.refresh(); } else { setError(res.error ?? 'Update failed'); toast(res.error ?? 'Update failed', 'error'); }
    });
  }

  function togglePick(id: string) {
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }
  async function runBulk(
    action: (ids: string[]) => Promise<{ ok: boolean; error?: string }>,
    verb: string,
    confirmOpts?: { title?: string; message: string; confirmLabel?: string; danger?: boolean },
  ) {
    const ids = Array.from(picked);
    if (!ids.length) return;
    if (confirmOpts && !(await confirmDialog(confirmOpts))) return;
    setError('');
    startTransition(async () => {
      const res = await action(ids);
      if (!res.ok) toast(res.error ?? 'Some items could not be updated', 'error');
      else toast(`${verb} ${ids.length} application${ids.length === 1 ? '' : 's'}`, 'success');
      setPicked(new Set());
      router.refresh();
    });
  }

  if (applications.length === 0 && archivedApplications.length === 0) {
    return (
      <EmptyState
        icon="A"
        title="No agent applications yet"
        description="Submissions from the public Become an Agent form will appear here for review. Approving an application opens its due-diligence file automatically."
        actionHref="/agent-dd"
        actionLabel="Go to Due Diligence"
      />
    );
  }

  return (
    <div className="space-y-5">
      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      <div className="grid gap-3 md:grid-cols-5">
        <CountCard label="All applications" value={counts.ALL} active={!viewArchived && statusFilter === 'ALL'} onClick={() => { setViewArchived(false); setStatusFilter('ALL'); }} />
        {STATUSES.map((status) => (
          <CountCard
            key={status}
            label={status.replace(/_/g, ' ')}
            value={counts[status] ?? 0}
            active={!viewArchived && statusFilter === status}
            onClick={() => { setViewArchived(false); setStatusFilter(status); }}
          />
        ))}
      </div>

      <div className="flex flex-wrap gap-1.5">
        <span className="self-center text-xs font-medium text-gray-400">Saved views:</span>
        <button
          onClick={() => { setViewArchived(false); setAwaitingDdOnly(false); setStatusFilter('ALL'); }}
          className={`rounded-full px-3 py-1 text-xs font-semibold ${!viewArchived && !awaitingDdOnly && statusFilter === 'ALL' ? 'bg-navy text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
        >
          All ({counts.ALL})
        </button>
        <button
          onClick={() => { setViewArchived(false); setStatusFilter('NEW'); setAwaitingDdOnly(false); }}
          className={`rounded-full px-3 py-1 text-xs font-semibold ${!viewArchived && statusFilter === 'NEW' && !awaitingDdOnly ? 'bg-navy text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
        >
          Needs triage ({counts.NEW ?? 0})
        </button>
        <button
          onClick={() => { setViewArchived(false); setAwaitingDdOnly(true); setStatusFilter('ALL'); }}
          className={`rounded-full px-3 py-1 text-xs font-semibold ${!viewArchived && awaitingDdOnly ? 'bg-navy text-white' : awaitingDdCount > 0 ? 'bg-amber-100 text-amber-700 hover:bg-amber-200' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
        >
          Awaiting DD file ({awaitingDdCount})
        </button>
        <button
          onClick={() => { setViewArchived(true); setAwaitingDdOnly(false); setStatusFilter('ALL'); }}
          className={`rounded-full px-3 py-1 text-xs font-semibold ${viewArchived ? 'bg-navy text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
        >
          Archived{viewArchived ? ` (${archivedApplications.length})` : ''}
        </button>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-gray-900">{viewArchived ? 'Archived applications' : 'Review queue'}</h2>
          <p className="text-xs text-gray-400">
            {viewArchived
              ? 'Hidden from the active queue but kept on record. Restore to bring back, or permanently delete (no evidence only).'
              : 'Approve opens a linked DD file. Approved records are locked - archive or permanently delete instead.'}
          </p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center md:w-auto">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, business, email, phone, address"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm sm:w-80"
          />
          <a
            href={`/api/applications/export${viewArchived ? '?archived=true' : ''}`}
            className="shrink-0 rounded-lg border border-gray-300 px-3 py-2 text-center text-xs font-semibold text-gray-700 hover:bg-gray-50"
            title="Download the current queue as an Excel spreadsheet"
          >
            ⬇ Export Excel
          </a>
        </div>
      </div>

      {/* Bulk toolbar */}
      {canManage && visible.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-1.5 text-gray-500">
            <input
              type="checkbox"
              checked={visible.every((a) => picked.has(a.id))}
              onChange={(e) => {
                setPicked((prev) => {
                  const next = new Set(prev);
                  if (e.target.checked) visible.forEach((a) => next.add(a.id));
                  else visible.forEach((a) => next.delete(a.id));
                  return next;
                });
              }}
              className="h-3.5 w-3.5"
            />
            Select all
          </label>
          {picked.size > 0 && (
            <div className="flex flex-wrap items-center gap-3 rounded-lg border border-navy/20 bg-navy/5 px-3 py-1.5">
              <span className="font-semibold text-navy">{picked.size} selected</span>
              {viewArchived ? (
                <button onClick={() => runBulk(bulkUnarchiveApplicationsAction, 'Restored')} disabled={isPending} className="font-semibold text-navy hover:underline disabled:opacity-50">Restore</button>
              ) : (
                <button onClick={() => runBulk(bulkArchiveApplicationsAction, 'Archived', { title: 'Archive applications', message: `Archive ${picked.size} application(s)? They move to the Archived view (DD files included).`, confirmLabel: 'Archive' })} disabled={isPending} className="font-semibold text-amber-700 hover:underline disabled:opacity-50">Archive</button>
              )}
              <button onClick={() => setPicked(new Set())} className="text-gray-500 hover:underline">Clear</button>
            </div>
          )}
        </div>
      )}

      <div className="space-y-4">
        {visible.length === 0 && (
          <div className="rounded-xl border border-gray-200 bg-white px-4 py-8 text-center text-sm text-gray-400">
            {viewArchived ? 'No archived applications.' : 'No applications match the current filters.'}
          </div>
        )}

        {visible.map((a) => {
          const score = completeness(a);
          const flags = reviewFlags(a);
          const isExpanded = expanded === a.id;
          const locked = a.status === 'APPROVED' || !!a.ddFile;

          return (
            <article key={a.id} className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
              <div className="grid gap-4 p-4 lg:grid-cols-[1.2fr_1fr_auto]">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {canManage && (
                      <input
                        type="checkbox"
                        checked={picked.has(a.id)}
                        onChange={() => togglePick(a.id)}
                        className="h-4 w-4"
                        aria-label="Select application"
                      />
                    )}
                    <h3 className="truncate text-lg font-semibold text-gray-900">{businessName(a)}</h3>
                    <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${statusClasses(a.status)}`}>
                      {a.status}
                    </span>
                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-600">
                      {a.applicantType === 'INDIVIDUAL' ? 'Individual' : 'Business'}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-gray-600">Owner: {fullName(a)}</p>
                  <p className="mt-1 text-xs text-gray-400">{a.email} - {a.businessPhone}</p>
                  <p className="mt-2 text-sm text-gray-700">{addressLine(a)}</p>
                </div>

                <div className="space-y-3">
                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium text-gray-500">Application completeness</span>
                      <span className="font-semibold text-gray-700">{score}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                      <div className="h-full rounded-full bg-navy" style={{ width: `${score}%` }} />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(flags.length ? flags : ['No review flags']).map((flag) => (
                      <span key={flag} className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600">
                        {flag}
                      </span>
                    ))}
                  </div>
                  {a.ddFile ? (
                    <Link href={`/agent-dd/${a.ddFile.id}`} className="inline-flex text-xs font-semibold text-navy hover:underline">
                      Open DD file - {a.ddFile.stage.replace(/_/g, ' ')}
                      {a.ddFile.riskRating ? ` - ${a.ddFile.riskRating} risk` : ''}
                    </Link>
                  ) : (
                    <p className="text-xs text-gray-400">{a.status === 'APPROVED' ? 'DD file pending refresh' : 'Approve to open DD file'}</p>
                  )}
                </div>

                <div className="flex flex-col gap-2 lg:w-44">
                  <button
                    type="button"
                    onClick={() => setExpanded(isExpanded ? null : a.id)}
                    className="rounded-lg border border-gray-300 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    {isExpanded ? 'Hide packet' : 'View packet'}
                  </button>

                  <a
                    href={`/api/applications/${a.id}/pdf`}
                    className="rounded-lg border border-gray-300 px-3 py-2 text-center text-xs font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    Download PDF
                  </a>

                  {viewArchived ? (
                    <>
                      {canManage && (
                        <button
                          type="button"
                          onClick={() => unarchive(a)}
                          disabled={isPending}
                          className="rounded-lg bg-navy px-3 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                        >
                          Restore
                        </button>
                      )}
                      {canHardDelete && (
                        <button
                          type="button"
                          onClick={() => forceDelete(a)}
                          disabled={isPending}
                          className="rounded-lg border border-red-300 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                          title="Permanently delete (blocked if evidence exists)"
                        >
                          Delete permanently
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      {canApprove && a.status !== 'APPROVED' && (
                        <button
                          type="button"
                          onClick={() => changeStatus(a.id, 'APPROVED')}
                          disabled={isPending}
                          className="rounded-lg bg-green-700 px-3 py-2 text-xs font-semibold text-white hover:bg-green-800 disabled:opacity-50"
                        >
                          Approve + open DD
                        </button>
                      )}
                      {canApprove && a.status === 'NEW' && (
                        <button
                          type="button"
                          onClick={() => changeStatus(a.id, 'REVIEWING')}
                          disabled={isPending}
                          className="rounded-lg bg-navy px-3 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                        >
                          Start review
                        </button>
                      )}
                      {canApprove && a.status !== 'REJECTED' && a.status !== 'APPROVED' && (
                        <button
                          type="button"
                          onClick={() => changeStatus(a.id, 'REJECTED')}
                          disabled={isPending}
                          className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                        >
                          Reject
                        </button>
                      )}
                      {canManage && (
                        <button
                          type="button"
                          onClick={() => { setEditingApplicant(editingApplicant === a.id ? null : a.id); setEditingAddress(null); }}
                          disabled={isPending}
                          className="rounded-lg border border-gray-300 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                          title="Correct the applicant's name, business, email, or business type"
                        >
                          {editingApplicant === a.id ? 'Close applicant' : 'Edit applicant'}
                        </button>
                      )}
                      {canManage && (
                        <button
                          type="button"
                          onClick={() => { setEditingAddress(editingAddress === a.id ? null : a.id); setEditingApplicant(null); }}
                          disabled={isPending}
                          className="rounded-lg border border-gray-300 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                          title="Correct the business/service address"
                        >
                          {editingAddress === a.id ? 'Close address' : 'Edit address'}
                        </button>
                      )}
                      {canManage && docuSignAvailable && (
                        <button
                          type="button"
                          onClick={() => setSigningId(signingId === a.id ? null : a.id)}
                          disabled={isPending}
                          className="rounded-lg border border-navy/30 px-3 py-2 text-xs font-semibold text-navy hover:bg-navy/5 disabled:opacity-50"
                          title="Send a PDF to the agent for e-signature via DocuSign"
                        >
                          {signingId === a.id ? 'Close e-sign' : 'Send for e-sign'}
                        </button>
                      )}
                      {canManage && (
                        <button
                          type="button"
                          onClick={() => archive(a)}
                          disabled={isPending}
                          className="rounded-lg border border-amber-200 px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-50 disabled:opacity-50"
                          title="Hide from the active queue but keep on record"
                        >
                          Archive
                        </button>
                      )}
                      {canApprove && !locked && (
                        <button
                          type="button"
                          onClick={() => remove(a)}
                          disabled={isPending}
                          className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                          title="Delete unapproved lead (keeps audit history)"
                        >
                          Delete
                        </button>
                      )}
                      {canHardDelete && locked && (
                        <button
                          type="button"
                          onClick={() => forceDelete(a)}
                          disabled={isPending}
                          className="rounded-lg border border-red-300 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                          title="Permanently delete incl. DD file (blocked if evidence exists)"
                        >
                          Delete permanently
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>

              {editingApplicant === a.id && !viewArchived && (
                <div className="border-t border-gray-200 bg-gray-50 p-4">
                  <ApplicantEditor
                    app={a}
                    pending={isPending}
                    onSave={(fields) => saveApplicant(a.id, fields)}
                    onCancel={() => setEditingApplicant(null)}
                  />
                </div>
              )}

              {editingAddress === a.id && !viewArchived && (
                <div className="border-t border-gray-200 bg-gray-50 p-4">
                  <AddressEditor
                    app={a}
                    pending={isPending}
                    onSave={(addr) => saveAddress(a.id, addr)}
                    onCancel={() => setEditingAddress(null)}
                  />
                </div>
              )}

              {signingId === a.id && !viewArchived && (
                <div className="border-t border-gray-200 bg-gray-50 p-4">
                  <DocuSignPanel app={a} onClose={() => setSigningId(null)} />
                </div>
              )}

              {isExpanded && (
                <div className="border-t border-gray-200 bg-gray-50 p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-semibold text-gray-900">Full application packet</h4>
                      <p className="text-xs text-gray-400">Received {new Date(a.createdAt).toLocaleString()}</p>
                    </div>
                    {a.ddFile && (
                      <Link href={`/agent-dd/${a.ddFile.id}`} className="rounded-lg bg-navy px-3 py-2 text-xs font-semibold text-white hover:opacity-90">
                        Continue DD file
                      </Link>
                    )}
                  </div>

                  <dl className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                    <Detail label="Owner / principal" value={fullName(a)} />
                    <Detail label="Business name" value={a.company} />
                    <Detail label="Applicant type" value={a.applicantType === 'INDIVIDUAL' ? 'Individual' : 'Business'} />
                    <Detail label="Email" value={a.email} />
                    <Detail label="Phone" value={a.businessPhone} />
                    <Detail label="Business address" value={addressLine(a)} />
                    <Detail label="Business type" value={choice(a.businessType, a.businessTypeOther)} />
                    <Detail label="Products to offer" value={a.productsOffered} />
                    <Detail label="How they found us" value={choice(a.howFound, a.howFoundOther)} />
                    <Detail label="Currently offers money services" value={yesNo(a.currentlyProvides, a.currentProvider)} />
                    <Detail label="Previously offered money services" value={yesNo(a.providedPast, a.pastProvider)} />
                    <Detail label="Declined before" value={yesNo(a.declinedBefore, a.declinedExplain)} />
                    <Detail label="Preferred language" value={choice(a.preferredLanguage, a.preferredLanguageOther)} />
                    <VolumeLocationsDetail a={a} canEdit={canManage && !viewArchived} />
                    <Detail label="Electronic signature" value={signatureLine(a)} />
                    <Detail label="Signature accepted" value={formatDateTime(a.signatureAcceptedAt)} />
                    <Detail label="Signer IP" value={a.signatureIp} />
                    <Detail label="Signer user agent" value={a.signatureUserAgent} />
                  </dl>
                  <div className="mt-3">
                    <EditableComments a={a} canEdit={canManage && !viewArchived} />
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
