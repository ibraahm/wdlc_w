'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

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

function methodsFor(c?: WidgetCountry): string[] {
  if (!c) return [];
  return Array.from(new Set(c.payoutTypes.map((t) => PAYOUT_LABELS[t] ?? t)));
}

// Opens on the flagship corridor rather than whatever sorts first alphabetically,
// and on later visits on the destination the visitor last chose.
const DEFAULT_SLUG = 'usa-to-djibouti';
const LAST_SLUG_KEY = 'wdl.sendMoney.lastSlug';

function flagUrl(iso2?: string): string | null {
  return iso2 ? `https://cdn.jsdelivr.net/gh/lipis/flag-icons/flags/4x3/${iso2.toLowerCase()}.svg` : null;
}

/**
 * "Start a transfer" widget. Mirrors the familiar remittance-calculator layout
 * but shows NO exchange rate, fee, or receive amount - World Direct Link is a
 * non-transactional, agent-settled money transmitter, so the honest, compliant
 * flow is: choose a destination + payout method, then start at an agent (where
 * the live rate and fee are disclosed). The "fee" and "transfer time" lines are
 * admin-controlled copy, not quotes.
 */
export default function SendMoneyWidget({
  countries,
  presetSlug,
  ctaHref = '/find-an-agent',
  transferTime = 'Within minutes',
  feeNote = 'Confirmed at your agent',
  appComingSoon = false,
}: {
  countries: WidgetCountry[];
  presetSlug?: string;
  ctaHref?: string;
  transferTime?: string;
  feeNote?: string;
  appComingSoon?: boolean;
}) {
  const router = useRouter();
  const [amount, setAmount] = useState('1000');
  // Preselect the page's corridor if given, else the flagship corridor, else the
  // first country - never a blank option.
  const has = (s?: string | null) => !!s && countries.some((c) => c.slug === s);
  const initialSlug = has(presetSlug) ? (presetSlug as string) : has(DEFAULT_SLUG) ? DEFAULT_SLUG : countries[0]?.slug ?? '';
  const [slug, setSlug] = useState(initialSlug);
  // Off corridor pages, reopen on the visitor's last choice (after mount, so the
  // server render and first client render match).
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
  const methods = methodsFor(country);
  const [method, setMethod] = useState('');
  const activeMethod = methods.includes(method) ? method : methods[0] ?? '';
  const destFlag = flagUrl(country?.iso2);
  // Payout is in USD by default; a corridor can override via the network map.
  const payoutCurrency = (country?.payoutCurrency || 'USD').toUpperCase();
  const payoutIsUsd = payoutCurrency === 'USD';

  function start() {
    const params = new URLSearchParams();
    if (country) params.set('to', country.name);
    if (activeMethod) params.set('payout', activeMethod);
    if (amount) params.set('amount', amount);
    router.push(`${ctaHref}${params.toString() ? `?${params.toString()}` : ''}`);
  }

  const pill = 'absolute right-0 top-0 h-full flex items-center gap-2 rounded-r-xl bg-primary px-4 text-white';
  const flagCls = 'w-7 h-7 rounded-full overflow-hidden flex-shrink-0 border-2 border-white/30 object-cover';

  return (
    <div className="w-full max-w-lg rounded-3xl border border-[#e4e9ef] bg-white p-6 shadow-2xl sm:p-7">
      <div className="mb-4 text-center">
        <h3 className="mb-1 text-xl font-bold text-primary-strong">Start Your Transfer</h3>
        <p className="text-sm text-ink/60">Choose a destination and payout method</p>
      </div>

      <div className="space-y-4">
        {/* You send */}
        <div className="space-y-2">
          <label htmlFor="send-amount" className="text-sm font-medium text-ink/60">You send</label>
          <div className="relative rounded-xl border border-[#e4e9ef] bg-ivory">
            <input
              id="send-amount"
              type="text"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))}
              placeholder="1000"
              aria-label="Amount you want to send"
              className="w-full bg-transparent px-4 py-4 pr-28 text-2xl font-bold text-ink outline-none sm:pr-32 sm:text-3xl"
            />
            <div className={pill}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="https://cdn.jsdelivr.net/gh/lipis/flag-icons/flags/4x3/us.svg" alt="" className={flagCls} />
              <span className="text-base font-bold">USD</span>
            </div>
          </div>
        </div>

        {/* Payout currency - USD by default; not an exchange rate */}
        <div className="flex items-center justify-center py-1">
          <div className="flex items-center gap-2 rounded-full bg-ivory px-4 py-2 text-sm font-medium text-ink/60">
            <span aria-hidden>↕</span>
            <span>{payoutIsUsd ? 'Paid out in US Dollars (USD)' : `Paid out in ${payoutCurrency}`}</span>
          </div>
        </div>

        {/* Send to (destination) */}
        <div className="space-y-2">
          <label htmlFor="send-to" className="text-sm font-medium text-ink/60">They receive in</label>
          <div className="relative rounded-xl border border-[#e4e9ef] bg-ivory">
            <select
              id="send-to"
              value={slug}
              onChange={(e) => chooseSlug(e.target.value)}
              aria-label="Destination country"
              className="w-full appearance-none truncate bg-transparent px-4 py-4 pr-24 text-lg font-bold text-ink outline-none sm:pr-36 sm:text-2xl"
            >
              {countries.map((c) => (
                <option key={c.slug} value={c.slug}>{c.name}</option>
              ))}
            </select>
            <div className={`${pill} pointer-events-none`}>
              {destFlag && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={destFlag} alt="" className={flagCls} />
              )}
              <span className="text-base font-bold">{payoutCurrency}</span>
              <span aria-hidden className="opacity-70">▾</span>
            </div>
          </div>
        </div>

        {/* Delivery method */}
        {methods.length > 0 && (
          <div className="space-y-2">
            <label htmlFor="delivery-method" className="text-sm font-medium text-ink/60">Delivery method</label>
            <select
              id="delivery-method"
              value={activeMethod}
              onChange={(e) => setMethod(e.target.value)}
              className="h-12 w-full rounded-xl border border-[#e4e9ef] bg-ivory px-4 font-semibold text-ink outline-none"
            >
              {methods.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
        )}
      </div>

      {/* Summary - no rate, no total; the fee line is an admin-controlled CTA */}
      <div className="mt-4 border-t border-[#e4e9ef] pt-2">
        <div className="flex items-center justify-between py-2">
          <span className="text-sm text-ink/60">Fees</span>
          <span className="text-sm font-semibold text-ink">{feeNote}</span>
        </div>
        <div className="flex items-center justify-between py-2">
          <span className="text-sm text-ink/60">Transfer time</span>
          <span className="text-sm font-semibold text-gold">{transferTime}</span>
        </div>
      </div>

      <button
        type="button"
        onClick={start}
        aria-label="Start money transfer"
        className="mt-3 h-12 w-full rounded-xl bg-gold text-base font-bold text-ivory transition-colors hover:bg-gold-light"
      >
        Get started
      </button>

      {appComingSoon && (
        <button
          type="button"
          disabled
          className="mt-2 h-11 w-full cursor-not-allowed rounded-xl border border-[#e4e9ef] bg-ivory text-sm font-semibold text-ink/50"
        >
          📱 Get the app - coming soon
        </button>
      )}

      <p className="mt-3 text-center text-[11px] leading-relaxed text-ink/50">
        Exchange rate and fees are confirmed at your authorized World Direct Link agent. Licensed U.S. money
        transmitter (NMLS&nbsp;1119263).
      </p>
    </div>
  );
}
