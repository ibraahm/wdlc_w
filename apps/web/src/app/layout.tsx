import type { Metadata } from 'next';
import './globals.css';
import { company } from '@/lib/company';
import { SITE_URL } from '@/lib/routes';
import { OPEN_GRAPH_DEFAULTS, TITLE_TEMPLATE } from '@/lib/page-metadata';
import { organizationJsonLd } from '@/lib/seo-schema';
import { getSocialLinks } from '@/lib/social';
import JsonLd from '@/components/JsonLd';
import Announcements from '@/components/Announcement';
import MaintenanceViewingBar from '@/components/MaintenanceViewingBar';
import { getAnnouncements } from '@/lib/announcements';
import localFont from 'next/font/local';

// Self-hosted brand fonts (latin subset, OFL - licenses in src/fonts): no
// request to Google, preloaded, and size-adjusted fallbacks so text doesn't
// shift when they load. Exposed as --font-brand-serif/-sans for --display / --body.
const display = localFont({
  src: [
    { path: '../fonts/cormorant-garamond-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/cormorant-garamond-latin-400-italic.woff2', weight: '400', style: 'italic' },
  ],
  variable: '--font-brand-serif',
  display: 'swap',
  fallback: ['Georgia', 'serif'],
});
const body = localFont({
  src: [
    { path: '../fonts/dm-sans-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/dm-sans-latin-600-normal.woff2', weight: '600', style: 'normal' },
  ],
  variable: '--font-brand-sans',
  display: 'swap',
  fallback: ['system-ui', 'sans-serif'],
});

// The mobile menu and the current-page mark on the header links, as a plain
// inline script: it runs as the page is parsed, without waiting for React.
// Clicks are handled on the document because the header ([data-menu-button],
// [data-mobile-panel] in SiteNav) is replaced when a visitor moves between /us
// and /company. The is-open class and aria-current are styled in globals.css.
const HEADER_SCRIPT = `(function () {
  function setMenu(open) {
    var button = document.querySelector('[data-menu-button]');
    var panel = document.querySelector('[data-mobile-panel]');
    if (button) { button.classList.toggle('is-open', open); button.setAttribute('aria-expanded', String(open)); button.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); }
    if (panel) panel.classList.toggle('is-open', open);
  }

  function markCurrent() {
    var links = document.querySelectorAll('.site-header a[href], .utility-bar a[href]');
    for (var i = 0; i < links.length; i++) {
      if (links[i].pathname === location.pathname && !links[i].hash && !links[i].classList.contains('brand')) links[i].setAttribute('aria-current', 'page');
      else links[i].removeAttribute('aria-current');
    }
  }

  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!(target instanceof Element)) return;
    var button = target.closest('[data-menu-button]');
    if (button) setMenu(!button.classList.contains('is-open'));
    else if (target.closest('[data-mobile-panel] a')) setMenu(false);
  });
  document.addEventListener('keydown', function (event) { if (event.key === 'Escape') setMenu(false); });

  ['pushState', 'replaceState'].forEach(function (name) {
    var original = history[name];
    history[name] = function () { var result = original.apply(this, arguments); setTimeout(markCurrent, 0); return result; };
  });
  window.addEventListener('popstate', function () { setTimeout(markCurrent, 0); });
  markCurrent();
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
  const [socialLinks, announcements] = await Promise.all([getSocialLinks(), getAnnouncements()]);
  const socialProfiles = socialLinks.map((l) => l.url);

  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <JsonLd data={organizationJsonLd(socialProfiles)} />
        {/* Above the sticky header, so the bars scroll away with the page. */}
        <Announcements items={announcements} />
        {/* Header and footer are rendered by the section layouts (/us and
            /company), each with its own navigation. */}
        {children}
        <MaintenanceViewingBar />
        <script dangerouslySetInnerHTML={{ __html: HEADER_SCRIPT }} />
      </body>
    </html>
  );
}
