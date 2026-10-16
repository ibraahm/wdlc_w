'use client';

import { useEffect, useRef, useState } from 'react';

export type RowMenuItem =
  | { label: string; href: string; external?: boolean; danger?: boolean }
  | { label: string; onClick: () => void; danger?: boolean; disabled?: boolean };

/** "⋯" overflow menu for secondary row actions, so rows show one or two primary buttons. */
export default function RowMenu({ items, label = 'More actions' }: { items: RowMenuItem[]; label?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) { if (!ref.current?.contains(e.target as Node)) setOpen(false); }
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') setOpen(false); }
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const itemClass = (danger?: boolean) =>
    `block w-full rounded-md px-3 py-2 text-left text-sm disabled:opacity-50 ${danger ? 'text-red-700 hover:bg-red-50' : 'text-navy hover:bg-gold/10'}`;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-smoke bg-white text-navy hover:border-gold"
      >
        <span aria-hidden="true" className="text-base leading-none">⋯</span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-30 mt-1 w-52 rounded-lg border border-smoke bg-white p-1 shadow-lg">
          {items.map((item) =>
            'href' in item ? (
              <a
                key={item.label}
                role="menuitem"
                href={item.href}
                {...(item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                className={itemClass(item.danger)}
                onClick={() => setOpen(false)}
              >
                {item.label}
              </a>
            ) : (
              <button
                key={item.label}
                role="menuitem"
                type="button"
                disabled={item.disabled}
                className={itemClass(item.danger)}
                onClick={() => { setOpen(false); item.onClick(); }}
              >
                {item.label}
              </button>
            ),
          )}
        </div>
      )}
    </div>
  );
}
