import type { Metadata } from 'next';
import './globals.css';
import Script from 'next/script';
import VisitBeacon from '@/components/VisitBeacon';
import MaintenanceViewingBar from '@/components/MaintenanceViewingBar';
import Announcement, { type AnnouncementConfig } from '@/components/Announcement';
import { company } from '@/lib/site';
import { getCmsSetting } from '@/lib/cms';
import localFont from 'next/font/local';

// Self-hosted brand fonts (latin subset, OFL - licenses in src/fonts): no
// request to Google, preloaded, and size-adjusted fallbacks so text doesn't
// shift when they load. Exposed as --font-brand-serif/-sans for --display / --body.
const display = localFont({
  src: [
    { path: '../fonts/cormorant-garamond-latin-300-normal.woff2', weight: '300', style: 'normal' },
    { path: '../fonts/cormorant-garamond-latin-300-italic.woff2', weight: '300', style: 'italic' },
    { path: '../fonts/cormorant-garamond-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/cormorant-garamond-latin-400-italic.woff2', weight: '400', style: 'italic' },
  ],
  variable: '--font-brand-serif',
  display: 'swap',
  fallback: ['Georgia', 'serif'],
});
const body = localFont({
  src: [
    { path: '../fonts/dm-sans-latin-300-normal.woff2', weight: '300', style: 'normal' },
    { path: '../fonts/dm-sans-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/dm-sans-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: '../fonts/dm-sans-latin-600-normal.woff2', weight: '600', style: 'normal' },
  ],
  variable: '--font-brand-sans',
  display: 'swap',
  fallback: ['system-ui', 'sans-serif'],
});

export const metadata: Metadata = {
  // No title template: every page title already ends with the brand.
  title: `${company.legalName} - ${company.tagline}`,
  description:
    'World Direct Link, Corp. is a licensed U.S. money transmitter (NMLS 1119263) helping customers support their families abroad since 1999.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://worlddirectlink.com'),
  openGraph: { siteName: company.legalName, type: 'website' },
  // The file-based opengraph-image is auto-used for both og:image and
  // twitter:image; this sets the large-image card type for X/Twitter shares.
  // No title/description here: Next merges this object down into every page,
  // so a fixed title would make every page's card read as the company name.
  twitter: { card: 'summary_large_image' },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Maintenance mode is handled by middleware.ts (with a team unlock).
  // Admin-controlled site notices (up to 3). Prefer the new `announcements`
  // array; fall back to the legacy single `announcement` object.
  const parse = (raw: unknown): unknown => {
    if (typeof raw === 'string') { try { return JSON.parse(raw); } catch { return null; } }
    return raw;
  };
  let announcements: AnnouncementConfig[] = [];
  const arrRaw = parse(await getCmsSetting<unknown>('announcements', null));
  if (Array.isArray(arrRaw)) {
    announcements = arrRaw.filter((a) => a && typeof a === 'object').slice(0, 3) as AnnouncementConfig[];
  } else {
    const single = parse(await getCmsSetting<unknown>('announcement', null));
    if (single && typeof single === 'object') announcements = [single as AnnouncementConfig];
  }
  const anyAnnouncement = announcements.some((a) => a?.enabled && (a.message ?? '').trim());

  const freshdeskWidgetId = process.env.NEXT_PUBLIC_FRESHDESK_WIDGET_ID;

  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        {anyAnnouncement && <Announcement items={announcements} />}
        <div className="progress" id="progress" />
        {/* Header and footer are rendered by the section layouts (/us and
            /company), each with its own navigation. */}
        {children}
        <VisitBeacon />
        {freshdeskWidgetId && (
          <>
            <Script id="freshdesk-widget-settings" strategy="afterInteractive">{`
window.fwSettings = { widget_id: ${JSON.stringify(freshdeskWidgetId)} };
!function(){if("function"!=typeof window.FreshworksWidget){var n=function(){n.q.push(arguments)};n.q=[],window.FreshworksWidget=n}}()
            `}</Script>
            <Script
              id="freshdesk-widget"
              src={`https://widget.freshworks.com/widgets/${freshdeskWidgetId}.js`}
              strategy="lazyOnload"
            />
          </>
        )}
        {/* Drives the SiteNav markup ([data-header], [data-menu-button],
            [data-mobile-panel]) and the #progress bar above; the is-solid /
            is-open classes it toggles are styled in globals.css. */}
        <Script id="design-effects" strategy="afterInteractive">{`
(function () {
  var header = document.querySelector('[data-header]');
  var progress = document.querySelector('#progress');
  var menuButton = document.querySelector('[data-menu-button]');
  var mobilePanel = document.querySelector('[data-mobile-panel]');

  function updateScroll() {
    var scrollY = window.scrollY;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var ratio = max > 0 ? scrollY / max : 0;
    if (header) header.classList.toggle('is-solid', scrollY > 40);
    if (progress) progress.style.width = (ratio * 100) + '%';
  }

  function closeMenu() {
    if (menuButton) { menuButton.classList.remove('is-open'); menuButton.setAttribute('aria-expanded', 'false'); }
    if (mobilePanel) mobilePanel.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  if (menuButton) {
    menuButton.addEventListener('click', function () {
      var open = !menuButton.classList.contains('is-open');
      menuButton.classList.toggle('is-open', open);
      menuButton.setAttribute('aria-expanded', String(open));
      if (mobilePanel) mobilePanel.classList.toggle('is-open', open);
      document.body.style.overflow = open ? 'hidden' : '';
    });
  }
  if (mobilePanel) {
    mobilePanel.querySelectorAll('a').forEach(function (link) { link.addEventListener('click', closeMenu); });
  }

  window.addEventListener('scroll', updateScroll, { passive: true });
  window.addEventListener('resize', updateScroll);
  updateScroll();
})();
        `}</Script>
        <MaintenanceViewingBar />
      </body>
    </html>
  );
}
