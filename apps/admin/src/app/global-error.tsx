'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import './globals.css';

// Catches render/layout errors. The most common one in production is a stale
// JS chunk right after a deploy (the open tab references the previous build).
// We detect that and reload once to pull the new build, instead of showing a
// raw "Application error" to the user.
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const msg = `${error?.name ?? ''} ${error?.message ?? ''}`.toLowerCase();
  const isChunkError =
    msg.includes('chunkloaderror') ||
    msg.includes('loading chunk') ||
    msg.includes('loading css chunk') ||
    msg.includes('dynamically imported module') ||
    msg.includes('failed to fetch');

  useEffect(() => {
    if (!isChunkError) return;
    // Guard against reload loops: only auto-reload once per 30s.
    const KEY = 'wdlc_chunk_reload_at';
    const last = Number(sessionStorage.getItem(KEY) || 0);
    if (Date.now() - last > 30_000) {
      sessionStorage.setItem(KEY, String(Date.now()));
      window.location.reload();
    }
  }, [isChunkError]);

  return (
    <html lang="en">
      <body className="flex min-h-svh items-center justify-center p-6">
        <main className="max-w-md text-center">
          <h1 className="text-xl font-semibold text-navy">
            {isChunkError ? 'Updating to the latest version…' : 'Something went wrong'}
          </h1>
          <p className="mt-2 text-base text-muted">
            {isChunkError
              ? 'The app was just updated. Reloading to get the newest version.'
              : 'An unexpected error occurred. Please try again.'}
          </p>
          <div className="mt-6 flex justify-center gap-2">
            <Button onClick={() => window.location.reload()}>Reload</Button>
            <Button variant="secondary" onClick={() => reset()}>Try again</Button>
          </div>
        </main>
      </body>
    </html>
  );
}
