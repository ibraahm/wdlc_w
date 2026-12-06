import { announcementShows, type Announcement } from '@wdlc/shared/public-site/settings';

// Admin-controlled site notices. No client JavaScript: the bars sit in normal
// flow above the sticky header, and every dismiss control is a <label> bound to
// a hidden checkbox that CSS hides the notice on (see globals.css). So a notice
// - the popup above all - can always be closed, even before React hydrates, and
// the component costs the page nothing. Dismissal lasts for the page load, as
// a site notice should.

function Body({ a }: { a: Announcement }) {
  return (
    <>
      {a.title && <strong>{a.title} </strong>}
      {a.message}
      {a.link && (
        <a className="ann-link" href={a.link} target="_blank" rel="noopener noreferrer">
          {a.linkLabel || 'Learn more'}
        </a>
      )}
    </>
  );
}

/* eslint-disable @next/next/no-img-element -- an admin-entered remote URL, so
   next/image would need every possible host configured up front. */
function NoticeImage({ src, className }: { src: string; className: string }) {
  return <img className={className} src={src} alt="" />;
}
/* eslint-enable @next/next/no-img-element */

export default function Announcements({ items }: { items: Announcement[] }) {
  const bars = items.filter((a) => announcementShows(a, 'bar'));
  // One dialog at most: several popups at once would be hostile.
  const popup = items.find((a) => announcementShows(a, 'popup')) ?? null;
  if (!bars.length && !popup) return null;

  return (
    <>
      {bars.length > 0 && (
        <div role="region" aria-label="Site announcements">
          {bars.map((a, i) => (
            <div key={i}>
              <input type="checkbox" id={`ann-bar-${i}`} className="ann-toggle" aria-hidden tabIndex={-1} />
              <div className={`ann-bar ann-bar--${a.variant}`}>
                <p className="ann-bar__text">
                  {a.imageUrl && <NoticeImage src={a.imageUrl} className="ann-bar__img" />}
                  <Body a={a} />
                </p>
                <label className="ann-close" htmlFor={`ann-bar-${i}`} aria-label="Dismiss announcement">
                  &times;
                </label>
              </div>
            </div>
          ))}
        </div>
      )}

      {popup && (
        <>
          <input type="checkbox" id="ann-popup" className="ann-toggle" aria-hidden tabIndex={-1} />
          <div className="ann-popup" role="dialog" aria-modal="true" aria-label={popup.title || 'Site announcement'}>
            {/* Full-bleed label: clicking outside closes, with no script. */}
            <label className="ann-popup__backdrop" htmlFor="ann-popup" aria-label="Close announcement" />
            <div className={`ann-popup__card ann-popup__card--${popup.variant}`}>
              <label className="ann-close ann-popup__close" htmlFor="ann-popup" aria-label="Close">
                &times;
              </label>
              {popup.imageUrl && <NoticeImage src={popup.imageUrl} className="ann-popup__img" />}
              <div className="ann-popup__body">
                {popup.title && <h2 className="ann-popup__title">{popup.title}</h2>}
                <p>{popup.message}</p>
                {popup.link && (
                  <a className="button ann-popup__cta" href={popup.link} target="_blank" rel="noopener noreferrer">
                    {popup.linkLabel || 'Learn more'}
                  </a>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
