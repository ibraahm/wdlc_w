'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useVisitorCountry } from '@/lib/visitor-country';

export type WidgetCountry = {
  name: string;
  slug: string;
  payoutTypes: string[];
  iso2?: string;
  // The recipient's national currency (a fact), and the currency funds are
  // actually paid out in for this corridor. Payout defaults to USD unless the
  // network map specifies otherwise, so we never imply a payout currency we
  // can't stand behind.
  currency?: string;
  currencyCode?: string;
  payoutCurrency?: string; // defaults to 'USD'
};

const PAYOUT_LABELS: Record<string, string> = {
  'Cash Collection': 'Cash Pickup',
  'Cash Pickup': 'Cash Pickup',
  'Mobile Money': 'Mobile Wallet',
  'Mobile Wallet': 'Mobile Wallet',
  'Bank Transfer': 'Bank Deposit',
  'Bank Deposit': 'Bank Deposit',
};

// Opens on the flagship corridor rather than whatever sorts first alphabetically,
// and on later visits on the destination the visitor last chose.
const DEFAULT_SLUG = 'usa-to-djibouti';
const LAST_SLUG_KEY = 'wdl.sendMoney.lastSlug';

function methodsFor(c?: WidgetCountry): string[] {
  if (!c) return [];
  return Array.from(new Set(c.payoutTypes.map((t) => PAYOUT_LABELS[t] ?? t)));
}

// Flags are served from /public/flags (flag-icons 7.2.3, MIT; see LICENSE.txt
// there) - one per country in lib/country-facts.ts.
function flagUrl(iso2?: string): string | null {
  return iso2 ? `/flags/${iso2.toLowerCase()}.svg` : null;
}

/**
 * "Send money" widget. World Direct Link is a non-transactional, agent-settled
 * money transmitter, so there is no rate, fee or amount to quote here - the
 * live rate and fee are disclosed at the agent. The widget only asks what
 * changes where you go: the destination and how it's paid out, then hands both
 * to the agent finder. The time/fee line is admin-controlled copy, not a quote.
 */
export default function SendMoneyWidget({
  countries,
  presetSlug,
  ctaHref = '/find-an-agent',
  transferTime = 'Typically within minutes',
  feeNote = 'Confirmed at your agent',
}: {
  countries: WidgetCountry[];
  presetSlug?: string;
  ctaHref?: string;
  transferTime?: string;
  feeNote?: string;
}) {
  const router = useRouter();
  // Preselect the page's corridor if given, else the flagship corridor, else the
  // first country - never a blank option.
  const has = (s?: string | null) => !!s && countries.some((c) => c.slug === s);
  const initialSlug = has(presetSlug) ? (presetSlug as string) : has(DEFAULT_SLUG) ? DEFAULT_SLUG : countries[0]?.slug ?? '';
  const [slug, setSlug] = useState(initialSlug);
  // Off corridor pages, reopen on the visitor's last choice, else on the country
  // they're visiting from when we pay out there (after mount, so the server
  // render and first client render match).
  const visitorCountry = useVisitorCountry();
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    if (presetSlug) return;
    try {
      const last = localStorage.getItem(LAST_SLUG_KEY);
      if (has(last)) { setSlug(last as string); setRestored(true); }
    } catch { /* storage unavailable */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (presetSlug || restored || !visitorCountry) return;
    const local = countries.find((c) => c.iso2?.toUpperCase() === visitorCountry);
    if (local) setSlug(local.slug);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visitorCountry, restored]);
  function chooseSlug(next: string) {
    setSlug(next);
    setRestored(true);
    try { localStorage.setItem(LAST_SLUG_KEY, next); } catch { /* ignore */ }
  }

  const country = useMemo(() => countries.find((c) => c.slug === slug), [countries, slug]);
  const methods = methodsFor(country);
  const [method, setMethod] = useState('');
  const activeMethod = methods.includes(method) ? method : methods[0] ?? '';
  // A flag that fails to load is dropped rather than shown
  // broken. It renders only after hydration so the onError handler is attached
  // before the image can fail.
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  const [failedFlag, setFailedFlag] = useState<string | null>(null);
  const flagSrc = flagUrl(country?.iso2);
  const destFlag = mounted && flagSrc && flagSrc !== failedFlag ? flagSrc : null;
  const payoutCurrency = (country?.payoutCurrency || 'USD').toUpperCase();

  function start() {
    const params = new URLSearchParams();
    if (country) params.set('to', country.name);
    if (activeMethod) params.set('payout', activeMethod);
    router.push(`${ctaHref}${params.toString() ? `?${params.toString()}` : ''}`);
  }

  return (
    <div className="w-full max-w-md rounded-2xl border border-[#e4e9ef] bg-white p-5 shadow-xl sm:p-6">
      <label htmlFor="send-to" className="text-sm font-medium text-ink/60">Send money to</label>
      <div className="relative mt-2 flex items-center rounded-xl border border-[#e4e9ef] bg-ivory">
        {destFlag && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={destFlag} alt="" onError={() => setFailedFlag(destFlag)} className="pointer-events-none absolute left-4 h-6 w-6 rounded-full object-cover" />
        )}
        <select
          id="send-to"
          value={slug}
          onChange={(e) => chooseSlug(e.target.value)}
          className={`w-full appearance-none truncate bg-transparent py-3.5 pr-10 text-lg font-bold text-ink outline-none ${destFlag ? 'pl-14' : 'pl-4'}`}
        >
          {countries.map((c) => (
            <option key={c.slug} value={c.slug}>{c.name}</option>
          ))}
        </select>
        <span aria-hidden className="pointer-events-none absolute right-4 text-ink/50">▾</span>
      </div>

      {/* Payout method: buttons only when there's an actual choice. */}
      {methods.length > 1 ? (
        <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Payout method">
          {methods.map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={m === activeMethod}
              onClick={() => setMethod(m)}
              className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors ${
                m === activeMethod ? 'border-primary bg-primary text-white' : 'border-[#e4e9ef] bg-white text-ink/70 hover:border-gold'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      ) : null}

      <p className="mt-3 text-sm text-ink/60">
        {activeMethod ? <><span className="font-semibold text-ink">{activeMethod}</span>, paid in {payoutCurrency} · </> : null}
        {transferTime}. Rate and fees: {feeNote.charAt(0).toLowerCase() + feeNote.slice(1)}.
      </p>

      <button
        type="button"
        onClick={start}
        className="mt-4 h-12 w-full rounded-xl bg-gold text-base font-bold text-ivory transition-colors hover:bg-gold-light"
      >
        Find an agent →
      </button>

      <p className="mt-3 text-center text-[11px] text-ink/45">Licensed U.S. money transmitter · NMLS&nbsp;1119263</p>
    </div>
  );
}
