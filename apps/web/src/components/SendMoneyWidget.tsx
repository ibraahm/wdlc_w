'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

type WidgetCountry = { name: string; slug: string; payoutTypes: string[] };

const PAYOUT_LABELS: Record<string, string> = {
  'Cash Collection': 'Cash Pickup',
  'Cash Pickup': 'Cash Pickup',
  'Mobile Money': 'Mobile Wallet',
  'Mobile Wallet': 'Mobile Wallet',
  'Bank Transfer': 'Bank Deposit',
  'Bank Deposit': 'Bank Deposit',
};

const PAYOUT_ICON: Record<string, string> = {
  'Cash Pickup': '💵',
  'Mobile Wallet': '📱',
  'Bank Deposit': '🏦',
};

function methodsFor(c?: WidgetCountry): string[] {
  if (!c) return [];
  return Array.from(new Set(c.payoutTypes.map((t) => PAYOUT_LABELS[t] ?? t)));
}

/**
 * "Start a transfer" widget — mirrors the familiar remittance calculator layout
 * but shows no exchange rate, fee, or receive amount. World Direct Link is a
 * non-transactional, agent-settled money transmitter, so the honest, compliant
 * flow is: pick a destination + payout method, then start at an agent (where
 * the live rate and fee are disclosed). No rates here means no remittance-
 * disclosure exposure and no invented numbers.
 */
export default function SendMoneyWidget({
  countries,
  presetSlug,
  ctaHref = '/find-an-agent',
}: {
  countries: WidgetCountry[];
  presetSlug?: string;
  ctaHref?: string;
}) {
  const router = useRouter();
  const [amount, setAmount] = useState('');
  const [slug, setSlug] = useState(presetSlug ?? countries[0]?.slug ?? '');
  const country = useMemo(() => countries.find((c) => c.slug === slug), [countries, slug]);
  const methods = methodsFor(country);
  const [method, setMethod] = useState(methods[0] ?? '');

  // Keep the selected method valid when the country changes.
  const activeMethod = methods.includes(method) ? method : methods[0] ?? '';

  function start() {
    // Route the sender to find an agent; carry the corridor as context.
    const params = new URLSearchParams();
    if (country) params.set('to', country.name);
    if (activeMethod) params.set('payout', activeMethod);
    if (amount) params.set('amount', amount);
    router.push(`${ctaHref}${params.toString() ? `?${params.toString()}` : ''}`);
  }

  return (
    <div className="w-full max-w-md rounded-2xl border border-[#e4e9ef] bg-white p-6 shadow-xl sm:p-7">
      <div className="mb-5 text-center">
        <h2 className="text-lg font-bold text-primary-strong">Start Your Transfer</h2>
        <p className="text-sm text-ink/60">Pick a destination and payout method</p>
      </div>

      {/* You send */}
      <label className="mb-4 block">
        <span className="mb-1 block text-xs font-semibold text-ink/60">You send (optional)</span>
        <div className="flex items-stretch overflow-hidden rounded-xl border border-[#e4e9ef] focus-within:border-primary">
          <input
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))}
            placeholder="Amount"
            aria-label="Amount you send"
            className="min-w-0 flex-1 bg-transparent px-4 py-3 text-lg font-bold text-ink outline-none"
          />
          <span className="flex items-center gap-2 bg-primary-strong px-4 text-sm font-bold text-white">
            <span aria-hidden>🇺🇸</span> USD
          </span>
        </div>
      </label>

      {/* Destination */}
      <label className="mb-4 block">
        <span className="mb-1 block text-xs font-semibold text-ink/60">Send to</span>
        <select
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          aria-label="Destination country"
          className="w-full rounded-xl border border-[#e4e9ef] bg-white px-4 py-3 text-base font-semibold text-ink focus:border-primary focus:outline-none"
        >
          {countries.map((c) => (
            <option key={c.slug} value={c.slug}>{c.name}</option>
          ))}
        </select>
      </label>

      {/* Delivery method */}
      {methods.length > 0 && (
        <div className="mb-5">
          <span className="mb-1 block text-xs font-semibold text-ink/60">Delivery method</span>
          <div className="space-y-2">
            {methods.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMethod(m)}
                aria-pressed={activeMethod === m}
                className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
                  activeMethod === m ? 'border-primary bg-primary/5' : 'border-[#e4e9ef] hover:border-primary/50'
                }`}
              >
                <span aria-hidden className="text-lg">{PAYOUT_ICON[m] ?? '•'}</span>
                <span className="flex-1 text-sm font-semibold text-ink">{m}</span>
                {activeMethod === m && <span aria-hidden className="text-primary">✓</span>}
              </button>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={start}
        className="w-full rounded-xl bg-[#e8730c] px-6 py-3.5 text-base font-bold text-white transition-colors hover:bg-[#d0660a]"
      >
        Get started
      </button>

      <p className="mt-3 text-center text-[11px] leading-relaxed text-ink/50">
        Exchange rate and fees are confirmed at your authorized World Direct Link agent.
        World Direct Link is a licensed U.S. money transmitter (NMLS&nbsp;1119263).
      </p>
    </div>
  );
}
