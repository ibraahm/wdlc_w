'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';

export type RowMenuItem =
  | { label: string; href: string; external?: boolean; danger?: boolean }
  | { label: string; onClick: () => void; danger?: boolean; disabled?: boolean };

const MENU_WIDTH = 208;

/**
 * "⋯" overflow menu for secondary row actions, so rows show one or two primary
 * buttons. The menu is fixed-positioned against the viewport, so a card or table
 * with overflow:hidden can't clip it; it opens upward when there's no room below.
 */
export default function RowMenu({ items, label = 'More actions' }: { items: RowMenuItem[]; label?: string }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!open || !btnRef.current || !menuRef.current) return;
    const r = btnRef.current.getBoundingClientRect();
    const h = menuRef.current.offsetHeight;
    const below = r.bottom + 4 + h <= window.innerHeight;
    setPos({
      top: below ? r.bottom + 4 : Math.max(8, r.top - 4 - h),
      left: Math.min(window.innerWidth - MENU_WIDTH - 8, Math.max(8, r.right - MENU_WIDTH)),
    });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    function onDown(e: MouseEvent) {
      const t = e.target as Node;
      if (!btnRef.current?.contains(t) && !menuRef.current?.contains(t)) close();
    }
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') close(); }
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    // A fixed menu would drift from its button on scroll/resize, so just close it.
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [open]);

  const itemClass = (danger?: boolean) =>
    `block w-full rounded-md px-3 py-2 text-left text-sm disabled:opacity-50 ${danger ? 'text-red-700 hover:bg-red-50' : 'text-navy hover:bg-gold/10'}`;

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => { setPos(null); setOpen((v) => !v); }}
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-smoke bg-white text-navy hover:border-gold"
      >
        <span aria-hidden="true" className="text-base leading-none">⋯</span>
      </button>
      {open && (
        <div
          ref={menuRef}
          role="menu"
          style={{ position: 'fixed', top: pos?.top ?? 0, left: pos?.left ?? 0, width: MENU_WIDTH, visibility: pos ? 'visible' : 'hidden' }}
          className="z-50 rounded-lg border border-smoke bg-white p-1 shadow-lg"
        >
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
    </>
  );
}
