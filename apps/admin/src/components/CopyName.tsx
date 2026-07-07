'use client';

import { useState } from 'react';

/**
 * A suggested folder/file name shown in a mono chip with one-click copy —
 * staff paste it into Dropbox instead of inventing their own convention.
 */
export default function CopyName({ value, title }: { value: string; title?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable (e.g. non-secure context) — select-and-copy still works.
    }
  }

  return (
    <span className="inline-flex max-w-full items-center gap-1.5">
      <code
        title={title ?? value}
        className="truncate rounded-md border border-gray-200 bg-gray-50 px-2 py-1 font-mono text-[11px] text-gray-700"
      >
        {value}
      </code>
      <button
        type="button"
        onClick={copy}
        aria-label={`Copy name: ${value}`}
        className={`shrink-0 rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors ${
          copied ? 'border-green-200 bg-green-50 text-green-700' : 'border-gray-200 bg-white text-gray-500 hover:bg-gray-50'
        }`}
      >
        {copied ? '✓ Copied' : 'Copy'}
      </button>
    </span>
  );
}
