'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { COLLECT_PATH } from './collect-path';

// Fires a privacy-respecting, cookieless page-view beacon to the app's own
// same-origin collect route on each navigation. No third-party trackers, no
// cookies, no fingerprinting - the server derives only an approximate country
// (from the CDN) and a salted IP hash for unique-visitor counts.
export default function VisitBeacon() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname) return;
    const body = JSON.stringify({ path: pathname, referrer: document.referrer || undefined });
    try {
      if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
        navigator.sendBeacon(COLLECT_PATH, new Blob([body], { type: 'application/json' }));
      } else {
        fetch(COLLECT_PATH, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body,
          keepalive: true,
        }).catch(() => {});
      }
    } catch {
      /* analytics must never break the page */
    }
  }, [pathname]);

  return null;
}
