import type { Metadata } from 'next';
import './globals.css';
import VisitBeacon from '@wdlc/shared/analytics/VisitBeacon';
import { ANNOUNCEMENT_KEYS, MAX_ANNOUNCEMENTS } from '@wdlc/shared/public-site/settings';
import MaintenanceViewingBar from '@/components/MaintenanceViewingBar';
import Announcement, { type AnnouncementConfig } from '@/components/Announcement';
import FreshdeskWidget from '@/components/FreshdeskWidget';
import { company } from '@/lib/company';
import { SITE_URL } from '@/lib/routes';
import { FRESHDESK_WIDGET_ID } from '@/lib/public-env';
import { getCmsSetting } from '@/lib/cms';
import { OPEN_GRAPH_DEFAULTS, TITLE_TEMPLATE } from '@/lib/page-metadata';
import { organizationJsonLd } from '@/lib/seo-schema';
import { getSocialLinks } from '@/lib/social';
import JsonLd from '@/components/JsonLd';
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

// The scroll progress bar and the mobile menu, as a plain inline script: it
// runs as the page is parsed, without waiting for React. Clicks are handled on
// the document because the header ([data-menu-button], [data-mobile-panel] in
// SiteNav) is replaced when a visitor moves between /us and /company. The
// is-open class it toggles is styled in globals.css.
const DESIGN_EFFECTS = `(function () {
  var progress = document.getElementById('progress');

  function updateScroll() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var ratio = max > 0 ? window.scrollY / max : 0;
    if (progress) progress.style.width = (ratio * 100) + '%';
  }

  function setMenu(open) {
    var button = document.querySelector('[data-menu-button]');
    var panel = document.querySelector('[data-mobile-panel]');
    if (button) { button.classList.toggle('is-open', open); button.setAttribute('aria-expanded', String(open)); }
    if (panel) panel.classList.toggle('is-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
  }

  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!(target instanceof Element)) return;
    var button = target.closest('[data-menu-button]');
    if (button) setMenu(!button.classList.contains('is-open'));
    else if (target.closest('[data-mobile-panel] a')) setMenu(false);
  });

  window.addEventListener('scroll', updateScroll, { passive: true });
  window.addEventListener('resize', updateScroll);
  updateScroll();
})();`;

export const metadata: Metadata = {
  // Pages give a bare title and the template adds the brand; a page whose
  // title already names the brand sets `title.absolute`.
  title: { default: `${company.legalName} - ${company.tagline}`, template: TITLE_TEMPLATE },
  description:
    `${company.legalName} is a licensed U.S. money transmitter (NMLS ${company.nmls}) helping customers support their families abroad since ${company.foundedYear}.`,
  metadataBase: new URL(SITE_URL),
  openGraph: OPEN_GRAPH_DEFAULTS,
  // No title/description here: Next merges this object down into every page,
  // so a fixed title would make every page's card read as the company name.
  twitter: { card: 'summary_large_image' },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Admin-controlled site notices (up to 3). The `announcements` array is what
  // admin writes today; the single `announcement` object is the older key, still
  // read because databases saved before the change may hold only that.
  let announcements: AnnouncementConfig[] = [];
  const list = await getCmsSetting<unknown>(ANNOUNCEMENT_KEYS.list, null);
  if (Array.isArray(list)) {
    announcements = list.filter((a) => a && typeof a === 'object').slice(0, MAX_ANNOUNCEMENTS) as AnnouncementConfig[];
  } else {
    const single = await getCmsSetting<unknown>(ANNOUNCEMENT_KEYS.legacySingle, null);
    if (single && typeof single === 'object') announcements = [single as AnnouncementConfig];
  }
  const anyAnnouncement = announcements.some((a) => a?.enabled && (a.message ?? '').trim());

  const freshdeskWidgetId = FRESHDESK_WIDGET_ID;
  const socialProfiles = (await getSocialLinks()).map((l) => l.url);

  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <JsonLd data={organizationJsonLd(socialProfiles)} />
        {anyAnnouncement && <Announcement items={announcements} />}
        <div className="progress" id="progress" />
        {/* Header and footer are rendered by the section layouts (/us and
            /company), each with its own navigation. */}
        {children}
        <VisitBeacon />
        {freshdeskWidgetId && <FreshdeskWidget widgetId={freshdeskWidgetId} />}
        <script dangerouslySetInnerHTML={{ __html: DESIGN_EFFECTS }} />
        <MaintenanceViewingBar />
      </body>
    </html>
  );
}
