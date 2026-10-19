'use client';

import { useState } from 'react';

// A block of approved text with a one-click Copy button (press kit boilerplate).
export default function CopyBlock({ label, text }: { label: string; text: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked - the text is still selectable */
    }
  }
  return (
    <div className="rounded-xl border border-[#e4e9ef] bg-white p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#C9A84C]">{label}</p>
        <button type="button" onClick={copy} className="rounded-md border border-[#e4e9ef] px-3 py-1 text-xs font-semibold text-ink hover:border-primary">
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <p className="whitespace-pre-line leading-relaxed text-gray-700">{text}</p>
    </div>
  );
}
