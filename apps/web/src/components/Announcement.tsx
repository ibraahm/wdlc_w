'use client';

import { useEffect, useRef, useState } from 'react';

export type AnnouncementConfig = {
  enabled?: boolean;
  // Where the notice shows: a thin top bar, a centered popup, or both.
  placement?: 'bar' | 'popup' | 'both';
  // Colour theme for the bar (popup uses a neutral card with an accent stripe).
  variant?: 'info' | 'warning' | 'alert';
  title?: string;
  message?: string;
  imageUrl?: string;
  link?: string;
  linkLabel?: string;
};

function hasBar(c: AnnouncementConfig) {
  const p = c.placement ?? 'bar';
  return !!c.enabled && !!(c.message ?? '').trim() && (p === 'bar' || p === 'both');
}
function hasPopup(c: AnnouncementConfig) {
  const p = c.placement ?? 'bar';
  return !!c.enabled && !!(c.message ?? '').trim() && (p === 'popup' || p === 'both');
}

/**
 * Renders up to three admin-controlled site notices. Enabled "bar" notices
 * stack in one fixed container at the top (the fixed-header offset --ann-h is
 * measured once from the stack); the first enabled "popup" notice shows as a
 * single centered dialog (three popups at once would be hostile). Each is
 * dismissible for the current page load.
 */
export default function Announcement({ items }: { items: AnnouncementConfig[] }) {
  const bars = items.filter(hasBar);
  const popup = items.find(hasPopup) ?? null;

  const [dismissed, setDismissed] = useState<Set<number>>(new Set());
  const barsRef = useRef<HTMLDivElement>(null);
  const popupToggleRef = useRef<HTMLInputElement>(null);

  const anyBarVisible = bars.some((_, i) => !dismissed.has(i));

  // Push fixed content down by the stacked bars' total height.
  useEffect(() => {
    const root = document.documentElement;
    if (!anyBarVisible || !barsRef.current) {
      root.style.setProperty('--ann-h', '0px');
      return;
    }
    const el = barsRef.current;
    const set = () => root.style.setProperty('--ann-h', `${el.offsetHeight}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.style.setProperty('--ann-h', '0px');
    };
  }, [anyBarVisible]);

  // Popup: an uncontrolled checkbox is the source of truth for "dismissed" so
  // the notice can ALWAYS be closed with pure HTML/CSS (see the <label> close
  // controls) even if JS never hydrates - a blocking popup must never be able
  // to trap the page. JS only adds enhancements: Escape-to-close and body
  // scroll-lock synced to the checkbox. All of it is optional.
  useEffect(() => {
    const box = popupToggleRef.current;
    if (!popup || !box) return;
    const prev = document.body.style.overflow;
    const syncScroll = () => {
      document.body.style.overflow = box.checked ? prev : 'hidden';
    };
    syncScroll();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !box.checked) {
        box.checked = true;
        syncScroll();
      }
    };
    box.addEventListener('change', syncScroll);
    document.addEventListener('keydown', onKey);
    return () => {
      box.removeEventListener('change', syncScroll);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [popup]);

  return (
    <>
      {anyBarVisible && (
        <div ref={barsRef} className="announcement-stack" role="region" aria-label="Site announcements">
          {bars.map((c, i) =>
            dismissed.has(i) ? null : (
              <div key={i} className={`announcement-bar announcement-bar--${c.variant ?? 'info'}`}>
                <div className="announcement-bar__inner">
                  {c.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="announcement-bar__img" src={c.imageUrl} alt="" />
                  )}
                  <p className="announcement-bar__text">
                    {c.title && <strong>{c.title} </strong>}
                    {c.message}
                    {c.link && (
                      <a className="announcement-bar__link" href={c.link} target="_blank" rel="noopener noreferrer">
                        {c.linkLabel || 'Learn more'}
                      </a>
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  className="announcement-bar__close"
                  aria-label="Dismiss announcement"
                  onClick={() => setDismissed((prev) => new Set(prev).add(i))}
                >
                  ×
                </button>
              </div>
            ),
          )}
        </div>
      )}

      {popup && (
        <div className="announcement-popup-root">
          {/* Uncontrolled checkbox drives visibility via CSS (:checked hides the
              overlay). The close controls below are <label>s bound to it, so the
              popup is dismissible with zero JavaScript. */}
          <input
            ref={popupToggleRef}
            type="checkbox"
            id="wdl-ann-popup"
            className="announcement-popup__toggle"
            aria-hidden="true"
            tabIndex={-1}
          />
          <div
            className="announcement-popup"
            role="dialog"
            aria-modal="true"
            aria-label={popup.title || 'Site announcement'}
          >
            {/* Full-bleed backdrop label: click-outside closes, no JS needed. */}
            <label htmlFor="wdl-ann-popup" className="announcement-popup__backdrop" aria-label="Close announcement" />
            <div className={`announcement-popup__card announcement-popup__card--${popup.variant ?? 'info'}`}>
              <label htmlFor="wdl-ann-popup" className="announcement-popup__close" role="button" aria-label="Close">
                ×
              </label>
              {popup.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="announcement-popup__img" src={popup.imageUrl} alt="" />
              )}
              <div className="announcement-popup__body">
                {popup.title && <h2 className="announcement-popup__title">{popup.title}</h2>}
                <p className="announcement-popup__text">{popup.message}</p>
                {popup.link && (
                  <a className="announcement-popup__cta" href={popup.link} target="_blank" rel="noopener noreferrer">
                    {popup.linkLabel || 'Learn more'}
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
