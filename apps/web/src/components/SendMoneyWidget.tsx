'use client';

import { payoutMethods, type NetworkCountry } from '@/lib/network';
import { company } from '@/lib/company';
import { routes } from '@/lib/routes';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

type WidgetCountry = {
  name: string;
  slug: string;
  payoutTypes: NetworkCountry['payoutTypes'];
  iso2?: string;
  // The recipient's national currency (a fact), and the currency funds are
  // actually paid out in for this corridor. Payout defaults to USD unless the
  // network list specifies otherwise, so we never imply a payout currency we
  // can't stand behind.
  currency?: string;
  currencyCode?: string;
  payoutCurrency?: string; // defaults to 'USD'
};

// Opens on the flagship corridor rather than whatever sorts first alphabetically,
// and on later visits on the destination the visitor last chose.
const DEFAULT_SLUG = 'usa-to-djibouti';
const LAST_SLUG_KEY = 'wdl.sendMoney.lastSlug';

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
  transferTime,
  feeNote,
}: {
  countries: WidgetCountry[];
  presetSlug?: string;
  transferTime: string;
  feeNote: string;
}) {
  const router = useRouter();
  // Preselect the page's corridor if given, else the flagship corridor, else the
  // first country - never a blank option.
  const has = (s?: string | null) => !!s && countries.some((c) => c.slug === s);
  const initialSlug = has(presetSlug) ? (presetSlug as string) : has(DEFAULT_SLUG) ? DEFAULT_SLUG : countries[0]?.slug ?? '';
  const [slug, setSlug] = useState(initialSlug);
  // Off corridor pages, reopen on the visitor's last choice (after mount, so
  // the server render and first client render match).
  useEffect(() => {
    if (presetSlug) return;
    try {
      const last = localStorage.getItem(LAST_SLUG_KEY);
      if (has(last)) setSlug(last as string);
    } catch { /* storage unavailable */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  function chooseSlug(next: string) {
    setSlug(next);
    try { localStorage.setItem(LAST_SLUG_KEY, next); } catch { /* ignore */ }
  }

  const country = useMemo(() => countries.find((c) => c.slug === slug), [countries, slug]);
  const methods = country ? payoutMethods(country) : [];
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
    router.push(`${routes.findAgent.path}${params.toString() ? `?${params.toString()}` : ''}`);
  }

  return (
    <div className="card card-raised w-full max-w-md">
      <label htmlFor="send-to" className="label">Send money to</label>
      <div className="relative flex items-center">
        {destFlag && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={destFlag} alt="" width={24} height={24} onError={() => setFailedFlag(destFlag)} className="pointer-events-none absolute left-3.5 h-6 w-6 rounded-full object-cover" />
        )}
        <select
          id="send-to"
          value={slug}
          onChange={(e) => chooseSlug(e.target.value)}
          className={`input truncate text-lg font-semibold ${destFlag ? 'pl-12' : ''}`}
        >
          {countries.map((c) => (
            <option key={c.slug} value={c.slug}>{c.name}</option>
          ))}
        </select>
      </div>

      {/* Payout method: buttons only when there's an actual choice. */}
      {methods.length > 1 ? (
        <div className="chips mt-3" role="radiogroup" aria-label="Payout method">
          {methods.map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={m === activeMethod}
              onClick={() => setMethod(m)}
              className={`chip${m === activeMethod ? ' chip-solid' : ''}`}
            >
              {m}
            </button>
          ))}
        </div>
      ) : null}

      <p className="mt-3 text-sm text-ink-2">
        {activeMethod ? <><span className="font-semibold text-ink">{activeMethod}</span>, paid in {payoutCurrency} · </> : null}
        {transferTime}. Rate and fees: {feeNote.charAt(0).toLowerCase() + feeNote.slice(1)}.
      </p>

      <button
        type="button"
        onClick={start}
        className="button mt-4 w-full"
      >
        Find an agent →
      </button>

      <p className="meta mt-3 text-center">Licensed U.S. money transmitter · NMLS&nbsp;{company.nmls}</p>
    </div>
  );
}
