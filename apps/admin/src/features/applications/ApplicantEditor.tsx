'use client';

import { useState } from 'react';
import { HOW_FOUND, BUSINESS_TYPES, PRODUCTS, LANGUAGES } from '@wdlc/shared/agent-application/options';
import { isUsPhone, usPhoneDigits } from '@wdlc/shared/validation';
import type { AgentApplication, ApplicantFields } from '@/features/applications/types';
import { inputCls } from '@/components/ui-admin';
import { ErrorBox } from '@/components/page';
import { yesNo } from '@/features/applications/display';

// Corrects the applicant's answers. The signature block and submission
// metadata are not editable - they are the attested record. Only fields that
// actually changed are sent, so the audit log shows real corrections.
function formatPhone(digits: string): string {
  const d = digits.slice(0, 10);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}

export default function ApplicantEditor({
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
  const [phone, setPhone] = useState(usPhoneDigits(app.businessPhone));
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

  const labelCls = 'mb-1 block text-[11px] font-semibold uppercase tracking-wide text-gray-500';
  const groupCls = 'mt-4 mb-2 border-t border-gray-200 pt-3 text-xs font-semibold text-gray-700';

  function submit() {
    setErr('');
    if (!firstName.trim() || !lastName.trim()) { setErr('First and last name are required.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setErr('Enter a valid email address.'); return; }
    if (!isUsPhone(phone)) { setErr('Enter a valid 10-digit U.S. business phone.'); return; }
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
    if (phone !== usPhoneDigits(app.businessPhone)) out.businessPhone = `+1${phone}`;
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
      <select value={value ? 'yes' : 'no'} onChange={(e) => set(e.target.value === 'yes')} className={inputCls}>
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
      <ErrorBox className="mb-3">{err}</ErrorBox>

      <div className="grid gap-3 md:grid-cols-2">
        <label className="block">
          <span className={labelCls}>Applying as</span>
          <select value={applicantType} onChange={(e) => setApplicantType(e.target.value)} className={inputCls}>
            <option value="BUSINESS">Business</option>
            <option value="INDIVIDUAL">Individual</option>
          </select>
        </label>
        <label className="block">
          <span className={labelCls}>Company / business name</span>
          <input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Leave empty for individual applicants" className={inputCls} />
        </label>
        <label className="block">
          <span className={labelCls}>First name</span>
          <input value={firstName} onChange={(e) => setFirstName(e.target.value)} className={inputCls} />
        </label>
        <label className="block">
          <span className={labelCls}>Last name</span>
          <input value={lastName} onChange={(e) => setLastName(e.target.value)} className={inputCls} />
        </label>
        <label className="block">
          <span className={labelCls}>Email</span>
          <input value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
        </label>
        <label className="block">
          <span className={labelCls}>Business phone</span>
          <input
            value={formatPhone(phone)}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').replace(/^1(?=\d{10})/, '').slice(0, 10))}
            inputMode="tel"
            placeholder="(404) 555-1234"
            className={inputCls}
          />
        </label>
        <label className="block">
          <span className={labelCls}>Business type</span>
          <select value={businessType} onChange={(e) => setBusinessType(e.target.value)} className={inputCls}>
            <option value="">Keep unchanged</option>
            {BUSINESS_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        {businessType === 'Other' && (
          <label className="block">
            <span className={labelCls}>Other business type</span>
            <input value={businessTypeOther} onChange={(e) => setBusinessTypeOther(e.target.value)} className={inputCls} />
          </label>
        )}
      </div>

      <p className={groupCls}>Background</p>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="block">
          <span className={labelCls}>How they heard about us</span>
          <select value={howFound} onChange={(e) => setHowFound(e.target.value)} className={inputCls}>
            <option value="">Keep unchanged</option>
            {HOW_FOUND.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        {howFound === 'Other' && (
          <label className="block">
            <span className={labelCls}>Other source</span>
            <input value={howFoundOther} onChange={(e) => setHowFoundOther(e.target.value)} className={inputCls} />
          </label>
        )}
        <label className="block">
          <span className={labelCls}>Products offered</span>
          <select value={productsOffered} onChange={(e) => setProductsOffered(e.target.value)} className={inputCls}>
            <option value="">Keep unchanged</option>
            {PRODUCTS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <label className="block">
          <span className={labelCls}>Preferred language</span>
          <select value={language} onChange={(e) => setLanguage(e.target.value)} className={inputCls}>
            <option value="">Keep unchanged</option>
            {LANGUAGES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        {language === 'Other' && (
          <label className="block">
            <span className={labelCls}>Other language</span>
            <input value={languageOther} onChange={(e) => setLanguageOther(e.target.value)} className={inputCls} />
          </label>
        )}
        <label className="block">
          <span className={labelCls}>Monthly transaction volume</span>
          <input value={monthlyVolume} onChange={(e) => setMonthlyVolume(e.target.value)} className={inputCls} />
        </label>
      </div>

      <p className={groupCls}>Money transfer history</p>
      <div className="grid gap-3 md:grid-cols-2">
        {yesNo(currentlyProvides, setCurrentlyProvides, 'Currently offers money transfer')}
        {currentlyProvides ? (
          <label className="block">
            <span className={labelCls}>Current provider</span>
            <input value={currentProvider} onChange={(e) => setCurrentProvider(e.target.value)} className={inputCls} />
          </label>
        ) : <div className="hidden md:block" />}
        {yesNo(providedPast, setProvidedPast, 'Offered money transfer in the past')}
        {providedPast ? (
          <label className="block">
            <span className={labelCls}>Past provider</span>
            <input value={pastProvider} onChange={(e) => setPastProvider(e.target.value)} className={inputCls} />
          </label>
        ) : <div className="hidden md:block" />}
        {yesNo(declinedBefore, setDeclinedBefore, 'Previously declined or cancelled')}
        {declinedBefore && (
          <label className="block md:col-span-2">
            <span className={labelCls}>Explanation</span>
            <textarea value={declinedExplain} onChange={(e) => setDeclinedExplain(e.target.value)} rows={2} className={inputCls} />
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
