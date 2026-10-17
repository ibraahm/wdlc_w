'use client';

import { useEffect, useState } from 'react';

// Our key markets get their own content; everyone else is grouped as US
// (senders, where we operate) or global.
export type Market = 'US' | 'SO' | 'KE' | 'GLOBAL';

export function marketFor(country: string | null): Market {
  return country === 'US' || country === 'SO' || country === 'KE' ? country : 'GLOBAL';
}

const KEY = 'wdl.visitorCountry';
let pending: Promise<string | null> | null = null;

function fetchCountry(): Promise<string | null> {
  try {
    const cached = sessionStorage.getItem(KEY);
    if (cached !== null) return Promise.resolve(cached || null);
  } catch { /* storage unavailable */ }
  pending ??= fetch('/api/visitor-country')
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => (typeof d?.country === 'string' ? d.country : null))
    .catch(() => null)
    .then((c) => {
      try { sessionStorage.setItem(KEY, c ?? ''); } catch { /* ignore */ }
      return c;
    });
  return pending;
}

/** Visitor's ISO country code; undefined while loading, null if unknown. */
export function useVisitorCountry(): string | null | undefined {
  const [country, setCountry] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    fetchCountry().then((c) => { if (live) setCountry(c); });
    return () => { live = false; };
  }, []);
  return country;
}
