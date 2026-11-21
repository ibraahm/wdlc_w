'use client';

import { useState, useEffect, type FormEvent } from 'react';
import {
  US_STATES,
  HOW_FOUND,
  BUSINESS_TYPES,
  PRODUCTS,
  LANGUAGES,
  DOLLAR_VOLUMES,
  DEFAULT_DOLLAR_VOLUME,
  LOCATION_COUNTS,
  DEFAULT_LOCATIONS,
} from './options';
import {
  US_COUNTRY,
  ESIGN_CONSENT_TEXT,
  formatUsPhoneInput,
  isValidUsPhone,
  toE164UsPhone,
  formatUsZip,
  isValidUsZip,
} from './utils';
import { Field, YesNo, Stepper } from './fields';
import { HumanVerificationField, QUICK_CHECK_PROMPT, isChallengeRejection, useHumanVerification } from '@/components/HumanVerification';
import { inputCls, postForm } from '@/components/form-shared';

type ApplicantType = 'INDIVIDUAL' | 'BUSINESS';

interface AgentApplicationFormProps {
  // Minutes of inactivity before a locally saved draft is considered expired.
  draftTimeoutMinutes?: number;
  // Select options from the CMS form "agent-application"; the built-in lists
  // apply when it has none.
  businessTypeOptions?: string[];
  howFoundOptions?: string[];
}

interface ZipLookupResult {
  city: string;
  state: string;
  zip: string;
}

const DRAFT_KEY = 'wdlc.agentApplication.draft';

export default function AgentApplicationForm({
  draftTimeoutMinutes = 30,
  businessTypeOptions,
  howFoundOptions,
}: AgentApplicationFormProps = {}) {
  const businessTypeList = businessTypeOptions?.length ? businessTypeOptions : BUSINESS_TYPES;
  const howFoundList = howFoundOptions?.length ? howFoundOptions : HOW_FOUND;
  const [applicantType, setApplicantType] = useState<ApplicantType | null>(null);
  const [step, setStep] = useState(0); // 0 = type selection
  const [draftRestored, setDraftRestored] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [businessType, setBusinessType] = useState('');
  const [businessTypeOther, setBusinessTypeOther] = useState('');
  const [country, setCountry] = useState(US_COUNTRY);
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [stateField, setStateField] = useState('');
  const [zip, setZip] = useState('');

  // Services & experience
  const [productsOffered, setProductsOffered] = useState(PRODUCTS[0]);
  const [currentlyProvides, setCurrentlyProvides] = useState<boolean | null>(null);
  const [currentProvider, setCurrentProvider] = useState('');
  const [providedPast, setProvidedPast] = useState<boolean | null>(null);
  const [pastProvider, setPastProvider] = useState('');
  const [declinedBefore, setDeclinedBefore] = useState<boolean | null>(null);
  const [declinedExplain, setDeclinedExplain] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState('');
  const [preferredLanguageOther, setPreferredLanguageOther] = useState('');
  const [monthlyVolume, setMonthlyVolume] = useState('');
  const [anticipatedDollarVolume, setAnticipatedDollarVolume] = useState(DEFAULT_DOLLAR_VOLUME);
  const [totalLocations, setTotalLocations] = useState(DEFAULT_LOCATIONS);
  const [howFound, setHowFound] = useState('');
  const [howFoundOther, setHowFoundOther] = useState('');
  const [comments, setComments] = useState('');
  const [signatureName, setSignatureName] = useState('');
  const [signatureTitle, setSignatureTitle] = useState('');
  const [signatureConsent, setSignatureConsent] = useState(false);

  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [zipLookupLoading, setZipLookupLoading] = useState(false);
  const [zipLookupMessage, setZipLookupMessage] = useState('');

  const isBusiness = applicantType === 'BUSINESS';

  // The question is only needed on the last step, where the form is signed.
  const hv = useHumanVerification('agent_application', step === 4);

  // ── Draft auto-save (localStorage) with a CMS-configured expiry ────────────
  // Restore a saved draft on mount if it hasn't expired.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) { setDraftRestored(true); return; }
      const saved = JSON.parse(raw) as { savedAt: number; data: Record<string, unknown> };
      const ageMin = (Date.now() - saved.savedAt) / 60000;
      if (ageMin > draftTimeoutMinutes) {
        localStorage.removeItem(DRAFT_KEY);
        setDraftRestored(true);
        return;
      }
      const d = saved.data;
      if (d.applicantType) setApplicantType(d.applicantType as ApplicantType);
      if (typeof d.step === 'number') setStep(d.step);
      setFirstName((d.firstName as string) ?? '');
      setLastName((d.lastName as string) ?? '');
      setEmail((d.email as string) ?? '');
      setPhone(formatUsPhoneInput((d.phone as string) ?? ''));
      setCompany((d.company as string) ?? '');
      setBusinessType((d.businessType as string) ?? '');
      setBusinessTypeOther((d.businessTypeOther as string) ?? '');
      setCountry(US_COUNTRY);
      setStreet((d.street as string) ?? '');
      setCity((d.city as string) ?? '');
      const savedState = (d.stateField as string) ?? '';
      setStateField(US_STATES.includes(savedState) ? savedState : '');
      setZip(formatUsZip((d.zip as string) ?? ''));
      setProductsOffered((d.productsOffered as string) ?? '');
      setCurrentProvider((d.currentProvider as string) ?? '');
      setPastProvider((d.pastProvider as string) ?? '');
      setMonthlyVolume((d.monthlyVolume as string) ?? '');
      setAnticipatedDollarVolume((d.anticipatedDollarVolume as string) || DEFAULT_DOLLAR_VOLUME);
      setTotalLocations((d.totalLocations as string) || DEFAULT_LOCATIONS);
      setHowFound((d.howFound as string) ?? '');
      setHowFoundOther((d.howFoundOther as string) ?? '');
      setComments((d.comments as string) ?? '');
      setSignatureName((d.signatureName as string) ?? '');
      setSignatureTitle((d.signatureTitle as string) ?? '');
      setSignatureConsent((d.signatureConsent as boolean) ?? false);
    } catch {
      /* ignore corrupt draft */
    }
    setDraftRestored(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist a draft whenever the user advances past the type selector.
  useEffect(() => {
    if (!draftRestored || submitted) return;
    if (step === 0 && !applicantType) return;
    const data = {
      applicantType, step, firstName, lastName, email, phone, company, businessType,
      businessTypeOther, country, street, city, stateField, zip, productsOffered,
      currentProvider, pastProvider, monthlyVolume, anticipatedDollarVolume, totalLocations, howFound,
      howFoundOther, comments, signatureName, signatureTitle, signatureConsent,
    };
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ savedAt: Date.now(), data }));
    } catch {
      /* storage full / unavailable */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applicantType, step, firstName, lastName, email, phone, company, businessType,
      businessTypeOther, country, street, city, stateField, zip, productsOffered,
      currentProvider, pastProvider, monthlyVolume, anticipatedDollarVolume, totalLocations, howFound,
      howFoundOther, comments, signatureName, signatureTitle, signatureConsent]);

  useEffect(() => {
    if (currentlyProvides !== false) return;
    setCurrentProvider('');
  }, [currentlyProvides]);

  useEffect(() => {
    if (providedPast !== false) return;
    setPastProvider('');
  }, [providedPast]);

  useEffect(() => {
    const zip5 = zip.replace(/\D/g, '').slice(0, 5);
    if (zip5.length !== 5) {
      setZipLookupMessage('');
      return;
    }

    const ctrl = new AbortController();
    setZipLookupLoading(true);
    setZipLookupMessage('');

    fetch(`/api/zip-lookup?zip=${zip5}`, { signal: ctrl.signal, cache: 'no-store' })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.city || !data.state) {
          throw new Error(data.error || 'ZIP lookup unavailable');
        }
        const result = data as ZipLookupResult;
        setCity(result.city);
        const match = US_STATES.find((s) => s.toLowerCase() === result.state.toLowerCase());
        if (match) setStateField(match);
        setZipLookupMessage('City and state filled from ZIP.');
      })
      .catch((err) => {
        if ((err as Error).name === 'AbortError') return;
        setZipLookupMessage('ZIP lookup unavailable. Please enter city and state.');
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setZipLookupLoading(false);
      });

    return () => ctrl.abort();
  }, [zip]);

  const stepLabels = isBusiness
    ? ['Type', 'Business', 'Location', 'Experience', 'Review']
    : ['Type', 'Your details', 'Location', 'Experience', 'Review'];

  function pickType(t: ApplicantType) {
    setApplicantType(t);
    setError('');
    setStep(1);
  }

  // Returns an error string if the current step is incomplete, else ''.
  function validateStep(s: number): string {
    if (s === 1) {
      if (!firstName.trim() || !lastName.trim()) return 'Please enter your first and last name.';
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return 'Please enter a valid email address.';
      if (!phone.trim()) return 'Please enter a phone number.';
      if (!isValidUsPhone(phone)) return 'Please enter a valid U.S. phone number.';
      if (isBusiness) {
        if (!company.trim()) return 'Please enter your company / business name.';
        if (!businessType) return 'Please select your type of business.';
        if (businessType === 'Other' && !businessTypeOther.trim()) return 'Please specify your industry.';
      }
    }
    if (s === 2) {
      if (!street.trim()) return 'Please enter your street address.';
      if (country !== US_COUNTRY) return 'Agent applications are currently available for U.S. locations only.';
      if (!US_STATES.includes(stateField)) return 'Please select a U.S. state.';
      if (!city.trim()) return 'Please enter your city.';
      if (!zip.trim()) return 'Please enter your ZIP code.';
      if (!isValidUsZip(zip)) return 'Please enter a valid U.S. ZIP code.';
    }
    if (s === 3) {
      if (!productsOffered || !PRODUCTS.includes(productsOffered)) return 'Please choose which products you plan to offer.';
      if (currentlyProvides === null) return 'Please indicate whether you currently offer money transfer services.';
      if (currentlyProvides && !currentProvider.trim()) return 'Please enter the company name for current money transfer services.';
      if (providedPast === null) return 'Please indicate whether you have offered money transfer services in the past.';
      if (providedPast && !pastProvider.trim()) return 'Please enter the company name for past money transfer services.';
      if (declinedBefore === null) return 'Please indicate whether you have been declined or had services cancelled.';
      if (declinedBefore && !declinedExplain.trim()) return 'Please briefly explain.';
      if (preferredLanguage === 'Other' && !preferredLanguageOther.trim()) return 'Please name the preferred language.';
      if (!anticipatedDollarVolume) return 'Please select your anticipated monthly dollar volume (USD).';
      if (isBusiness && !totalLocations.trim()) return 'Please enter your total number of locations.';
    }
    if (s === 4) {
      if (!howFound) return 'Please tell us how you found out about us.';
      if (howFound === 'Other' && !howFoundOther.trim()) return 'Please specify how you found us.';
      if (!signatureName.trim()) return 'Please type your full legal name as your electronic signature.';
      if (!signatureConsent) return 'Please accept the electronic signature certification.';
      if (hv.error) return hv.error;
      if (!hv.challenge) return 'Verification question is loading. Please try again.';
      if (!hv.answer.trim()) return QUICK_CHECK_PROMPT;
    }
    return '';
  }

  function validateApplication(): { step: number; error: string } {
    for (const s of [1, 2, 3, 4]) {
      const err = validateStep(s);
      if (err) return { step: s, error: err };
    }
    return { step: 4, error: '' };
  }

  function next() {
    const err = validateStep(step);
    if (err) { setError(err); return; }
    setError('');
    setStep((s) => Math.min(s + 1, 4));
  }
  function back() {
    setError('');
    setStep((s) => Math.max(s - (step === 1 ? 1 : 1), 0));
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const validation = validateApplication();
    if (validation.error) {
      setStep(validation.step);
      setError(validation.error);
      return;
    }
    setError('');
    setPending(true);

    if (!hv.challenge || !hv.answer.trim()) {
      if (!hv.challenge) void hv.refresh();
      setError(QUICK_CHECK_PROMPT);
      setPending(false);
      return;
    }

    const payload = {
      applicantType: applicantType ?? 'BUSINESS',
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      company: isBusiness ? company.trim() : undefined,
      businessStreet: street.trim(),
      businessCountry: US_COUNTRY,
      businessState: stateField.trim() || undefined,
      businessCity: city.trim(),
      businessZip: zip.trim(),
      businessPhone: toE164UsPhone(phone),
      email: email.trim(),
      howFound: howFound || undefined,
      howFoundOther: howFound === 'Other' ? howFoundOther.trim() : undefined,
      businessType: isBusiness ? businessType || undefined : undefined,
      businessTypeOther: isBusiness && businessType === 'Other' ? businessTypeOther.trim() : undefined,
      productsOffered: productsOffered || undefined,
      currentlyProvides: currentlyProvides ?? false,
      currentProvider: currentlyProvides ? currentProvider.trim() : undefined,
      providedPast: providedPast ?? false,
      pastProvider: providedPast ? pastProvider.trim() : undefined,
      declinedBefore: declinedBefore ?? false,
      declinedExplain: declinedBefore ? declinedExplain.trim() : undefined,
      preferredLanguage: preferredLanguage || undefined,
      preferredLanguageOther: preferredLanguage === 'Other' ? preferredLanguageOther.trim() : undefined,
      anticipatedDollarVolume: anticipatedDollarVolume || undefined,
      totalLocations: isBusiness ? totalLocations.trim() || undefined : undefined,
      comments: comments.trim(),
      signatureName: signatureName.trim(),
      signatureTitle: signatureTitle.trim() || undefined,
      signatureConsent,
      signatureConsentText: ESIGN_CONSENT_TEXT,
      signatureClientTimestamp: new Date().toISOString(),
      // Capture the signer's real browser so the record never shows the server
      // hop ("node"); the IP still comes from the request (forwarded by nginx).
      signatureUserAgent: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 500) : undefined,
      ...hv.fields,
    };

    try {
      const result = await postForm('/api/agent-application', payload);
      if (!result.ok) {
        const message = result.error || result.proxyError || 'Submission failed. Please review the form and try again.';
        if (isChallengeRejection(result.status, message)) void hv.refresh();
        setError(message);
        setPending(false);
        return;
      }
      setSubmitted(true);
      try { localStorage.removeItem(DRAFT_KEY); } catch { /* noop */ }
    } catch {
      setError('Service temporarily unavailable. Please try again later.');
    }
    setPending(false);
  }

  if (submitted) {
    return (
      <div className="callout callout-ok" role="status">
        <p className="font-semibold">
          Thank you - your {isBusiness ? 'business' : 'individual'} application has been received.
          Our agent onboarding team will be in touch shortly.
        </p>
      </div>
    );
  }

  if (step === 0) {
    return (
      <div>
        <p className="label">Are you applying as an individual or on behalf of a business?</p>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={() => pickType('INDIVIDUAL')} className="option-card">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
            <b>Individual</b>
            <small>Sole proprietor, no registered company</small>
          </button>
          <button type="button" onClick={() => pickType('BUSINESS')} className="option-card">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0H5m14 0h2M5 21H3m6-14h6m-6 4h6m-2 4h2" /></svg>
            <b>Business</b>
            <small>Registered company or multi-location store</small>
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="form">
      {/* Tapping the pill goes back to the applicant-type choice. */}
      <div className="flex items-center gap-3">
        <span className="meta">Applying as:</span>
        <button
          type="button"
          onClick={() => { setStep(0); setError(''); }}
          className="chip"
        >
          {isBusiness ? 'Business' : 'Individual'}
          <span>change</span>
        </button>
      </div>
      <Stepper steps={stepLabels} current={step} />

      <div key={step} className="step-panel">
        {step === 1 && (
          <div className="form">
            <h2 className="text-[1.5rem]">{isBusiness ? 'Business contact' : 'Your details'}</h2>
            <div className="form-grid">
              <Field label="First Name" required>
                <input value={firstName} onChange={(e) => setFirstName(e.target.value)} required className={inputCls} />
              </Field>
              <Field label="Last Name" required>
                <input value={lastName} onChange={(e) => setLastName(e.target.value)} required className={inputCls} />
              </Field>
            </div>
            {isBusiness && (
              <>
                <Field label="Company / Business Name" required>
                  <input value={company} onChange={(e) => setCompany(e.target.value)} required className={inputCls} />
                </Field>
                <Field label="Type of Business" required>
                  <select value={businessType} onChange={(e) => setBusinessType(e.target.value)} className={inputCls}>
                    <option value="" disabled>Select…</option>
                    {businessTypeList.map((b) => <option key={b} value={b}>{b}</option>)}
                  </select>
                </Field>
                {businessType === 'Other' && (
                  <Field label="Enter Industry" required>
                    <input value={businessTypeOther} onChange={(e) => setBusinessTypeOther(e.target.value)} className={inputCls} />
                  </Field>
                )}
              </>
            )}
            <div className="form-grid">
              <Field label="Phone" required>
                <div className="input input-group">
                  <span>+1</span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(formatUsPhoneInput(e.target.value))}
                    required
                    inputMode="tel"
                    autoComplete="tel-national"
                    placeholder="(404) 555-0123"
                  />
                </div>
                <p className="help">U.S. numbers only. Area code and prefix cannot start with 0 or 1.</p>
              </Field>
              <Field label="Email Address" required>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className={inputCls} />
              </Field>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="form">
            <h2 className="text-[1.5rem]">{isBusiness ? 'Business location' : 'Your address'}</h2>
            <p className="copy text-[0.9375rem]">
              {isBusiness
                ? 'Enter the physical address of the store or office where you will serve customers - not your home address or a PO box (unless that is genuinely your place of business).'
                : 'Enter the physical address where you will offer services - not a PO box.'}
            </p>
            <Field label={isBusiness ? 'Business street address' : 'Street address'} required>
              <input
                name="wdlc-street-entry"
                autoComplete="new-password"
                required
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                placeholder={isBusiness ? 'Address where you will serve customers' : 'Street address'}
                className={inputCls}
              />
              <p className="help">
                U.S. locations only. City and state fill from ZIP.{isBusiness ? ' Use your business location, not your home.' : ''}
              </p>
            </Field>
            <div className="form-grid">
              <Field label="Country" required>
                <div className="input flex items-center justify-between bg-cream">
                  <span className="font-semibold">{US_COUNTRY}</span>
                  <span className="meta">Locked</span>
                </div>
              </Field>
              <Field label="State" required>
                <select
                  required
                  name="wdlc-state-entry"
                  autoComplete="new-password"
                  className={inputCls}
                  value={stateField}
                  onChange={(e) => setStateField(e.target.value)}
                >
                  <option value="" disabled>Select...</option>
                  {US_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </Field>
            </div>
            <div className="form-grid">
              <Field label="City" required>
                <input
                  required
                  name="wdlc-city-entry"
                  autoComplete="new-password"
                  className={inputCls}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
              </Field>
              <Field label="ZIP Code" required>
                <div className="relative">
                  <input
                    required
                    name="wdlc-zip-entry"
                    className={inputCls}
                    value={zip}
                    onChange={(e) => setZip(formatUsZip(e.target.value))}
                    inputMode="numeric"
                    autoComplete="new-password"
                    placeholder="30303"
                  />
                  {zipLookupLoading && (
                    <span className="meta absolute right-3 top-1/2 -translate-y-1/2">checking...</span>
                  )}
                </div>
                {zipLookupMessage && (
                  <p className={`help ${zipLookupMessage.includes('filled') ? 'ok-text' : 'error'}`}>
                    {zipLookupMessage}
                  </p>
                )}
              </Field>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="form">
            <h2 className="text-[1.5rem]">Products &amp; experience</h2>
            <Field label="Which products do you plan to offer to consumers?" required>
              <select value={productsOffered} onChange={(e) => setProductsOffered(e.target.value)} className={inputCls}>
                <option value="" disabled>Select…</option>
                {PRODUCTS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </Field>

            <div className="fieldset">
              <p className="sub-title">Money transfer experience</p>
            <Field label="Do you currently offer money transfer services?" required>
              <YesNo name="currentlyProvides" value={currentlyProvides} onChange={setCurrentlyProvides} />
            </Field>
            {currentlyProvides && (
              <Field label="Current company name" required>
                <input value={currentProvider} onChange={(e) => setCurrentProvider(e.target.value)} className={inputCls} />
              </Field>
            )}

            <Field label="Have you offered money transfer services in the past?" required>
              <YesNo name="providedPast" value={providedPast} onChange={setProvidedPast} />
            </Field>
            {providedPast && (
              <Field label="Previous company name" required>
                <input value={pastProvider} onChange={(e) => setPastProvider(e.target.value)} className={inputCls} />
              </Field>
            )}

            <Field label="Have you been declined as an agent in the past or had services cancelled?" required>
              <YesNo name="declinedBefore" value={declinedBefore} onChange={setDeclinedBefore} />
            </Field>
            {declinedBefore && (
              <Field label="If Yes - Explain" required>
                <input value={declinedExplain} onChange={(e) => setDeclinedExplain(e.target.value)} className={inputCls} />
              </Field>
            )}

            </div>

            <div className="fieldset">
              <p className="sub-title">Your customers &amp; expected activity</p>
            <Field label="What is the preferred language for your consumer base?">
              <select value={preferredLanguage} onChange={(e) => setPreferredLanguage(e.target.value)} className={inputCls}>
                <option value="">Select…</option>
                {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </Field>
            {preferredLanguage === 'Other' && (
              <Field label="Enter Other Language" required>
                <input value={preferredLanguageOther} onChange={(e) => setPreferredLanguageOther(e.target.value)} className={inputCls} />
              </Field>
            )}

            <div className="form-grid">
              <Field label="Anticipated monthly dollar volume (USD)" required>
                <select value={anticipatedDollarVolume} onChange={(e) => setAnticipatedDollarVolume(e.target.value)} className={inputCls}>
                  <option value="" disabled>Select…</option>
                  {DOLLAR_VOLUMES.map((v) => <option key={v} value={v}>{v}</option>)}
                </select>
              </Field>
              {isBusiness && (
                <Field label="Total # of locations" required>
                  <select value={totalLocations} onChange={(e) => setTotalLocations(e.target.value)} className={inputCls}>
                    {LOCATION_COUNTS.map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                </Field>
              )}
            </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="form">
            <h2 className="text-[1.5rem]">Almost done</h2>
            <Field label="How did you find out about us?" required>
              <select value={howFound} onChange={(e) => setHowFound(e.target.value)} className={inputCls}>
                <option value="" disabled>Select…</option>
                {howFoundList.map((h) => <option key={h} value={h}>{h}</option>)}
              </select>
            </Field>
            {howFound === 'Other' && (
              <Field label="Please specify" required>
                <input value={howFoundOther} onChange={(e) => setHowFoundOther(e.target.value)} className={inputCls} />
              </Field>
            )}
            <Field label="Anything else you'd like us to know? (optional)">
              <textarea value={comments} onChange={(e) => setComments(e.target.value)} rows={3} placeholder="Questions, notes, or context for our team…" className={inputCls} />
            </Field>

            <div className="fieldset">
              <p className="sub-title">Electronic signature</p>
              <div className="form-grid">
                <Field label="Full legal name" required>
                  <input value={signatureName} onChange={(e) => setSignatureName(e.target.value)} className={inputCls} />
                </Field>
                <Field label="Title / role">
                  <input value={signatureTitle} onChange={(e) => setSignatureTitle(e.target.value)} className={inputCls} />
                </Field>
              </div>
              <label className="consent">
                <input
                  type="checkbox"
                  checked={signatureConsent}
                  onChange={(e) => setSignatureConsent(e.target.checked)}
                />
                <span>{ESIGN_CONSENT_TEXT}</span>
              </label>
            </div>

            <HumanVerificationField
              answer={hv.answer}
              challenge={hv.challenge}
              error={hv.error}
              loading={hv.loading}
              onAnswerChange={hv.setAnswer}
              onRefresh={() => { void hv.refresh(); }}
            />

            <div className="callout">
              <p className="sub-title mb-2">Review summary</p>
              <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
                <div><dt className="inline text-muted">Type: </dt><dd className="inline">{isBusiness ? 'Business' : 'Individual'}</dd></div>
                <div><dt className="inline text-muted">Name: </dt><dd className="inline">{firstName} {lastName}</dd></div>
                {isBusiness && <div><dt className="inline text-muted">Company: </dt><dd className="inline">{company}</dd></div>}
                <div><dt className="inline text-muted">Email: </dt><dd className="inline">{email}</dd></div>
                <div><dt className="inline text-muted">Phone: </dt><dd className="inline">{phone}</dd></div>
                <div><dt className="inline text-muted">Location: </dt><dd className="inline">{[city, stateField, country].filter(Boolean).join(', ')}</dd></div>
                {currentlyProvides && <div><dt className="inline text-muted">Current company: </dt><dd className="inline">{currentProvider}</dd></div>}
                {providedPast && <div><dt className="inline text-muted">Previous company: </dt><dd className="inline">{pastProvider}</dd></div>}
                {signatureName && <div><dt className="inline text-muted">Signed by: </dt><dd className="inline">{signatureName}</dd></div>}
              </dl>
            </div>
          </div>
        )}
      </div>

      {error && <p className="error" role="alert">{error}</p>}

      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={back}
          className="button button-secondary"
        >
          ← Back
        </button>
        {step < 4 ? (
          <button
            type="button"
            onClick={next}
            className="button"
          >
            Continue →
          </button>
        ) : (
          <button
            type="submit"
            disabled={pending}
            className="button"
          >
            {pending ? 'Submitting…' : 'Submit Application'}
          </button>
        )}
      </div>
    </form>
  );
}
