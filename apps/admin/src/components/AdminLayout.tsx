'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { logoutAction } from '@/features/auth/actions';
import type { AdminUser } from '@/lib/session';
import { roleLabel } from '@/lib/permissions';
import { PUBLIC_WEB_URL as CONFIGURED_SITE_URL } from '@/lib/public-env';
import { NAV_SECTIONS, isActive, tabsFor, type NavIcon, paths } from '@/lib/routes';
import { usePopoverDismiss } from '@/lib/use-popover-dismiss';
import { Badge } from './ui/Status';
import LinkTabs from '@/components/ui/LinkTabs';

// 24px line icons (stroke paths).
const ICONS: Record<NavIcon | 'menu' | 'close' | 'chevron', string> = {
  dashboard: 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z',
  inbox: 'M3 13h5l1.5 3h5L16 13h5M5 5h14l2 8v6H3v-6z',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3',
  menu: 'M4 6h16M4 12h16M4 18h16',
  settings: 'M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1M15 4v4M9 10v4M17 16v4',
  close: 'M6 6l12 12M18 6L6 18',
  chevron: 'M6 9l6 6 6-6',
};

function Icon({ name, className }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg className={className ?? 'h-[18px] w-[18px]'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

// The sidebar lists sections; a section's pages appear as tabs above the page.
const ALL_TABS = NAV_SECTIONS.flatMap((s) => s.tabs);
// Tabs and no breadcrumbs on these; breadcrumbs (no tabs) on pages below them.
const LANDING_PATHS = new Set([...ALL_TABS.map((t) => t.href), paths.account]);

// Public website URL. Prefer the build-time env; otherwise derive it from the
// current host at runtime (strip a leading admin./secure./portal./www. label →
// the apex domain) so it never points at localhost in production.
function publicSiteUrl(): string {
  if (CONFIGURED_SITE_URL) return CONFIGURED_SITE_URL;
  if (typeof window !== 'undefined') {
    const { protocol, hostname, port } = window.location;
    const parts = hostname.split('.');
    const apex = parts.length > 2 ? parts.slice(1).join('.') : hostname;
    const isLocal = hostname === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(hostname);
    return isLocal ? `${protocol}//${hostname}${port ? `:${port}` : ''}` : `${protocol}//${apex}`;
  }
  return '';
}

interface AdminLayoutProps {
  children: React.ReactNode;
  user: AdminUser;
}

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join('') || '?';
}

// Who is signed in, plus the account actions, behind one compact button.
function AccountMenu({ user, siteUrl }: { user: AdminUser; siteUrl: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => { setOpen(false); }, [pathname]);
  usePopoverDismiss([ref], open, () => setOpen(false));

  return (
    <div className="relative ml-auto" ref={ref}>
      <button type="button" className="account-btn" aria-haspopup="menu" aria-expanded={open} aria-label={`Account menu for ${user.name}`} onClick={() => setOpen((v) => !v)}>
        <span className="avatar" aria-hidden="true">{initials(user.name)}</span>
        <span className="hidden max-w-[220px] truncate sm:block">{user.name}</span>
        <Icon name="chevron" className="hidden h-4 w-4 text-muted sm:block" />
      </button>
      {open && (
        <div className="menu absolute right-0 top-[calc(100%+8px)] w-64" role="menu">
          <div className="mb-1.5 border-b px-3 pb-3 pt-2">
            <div className="cell-title truncate">{user.name}</div>
            <div className="cell-sub truncate">{user.email}</div>
            <Badge tone="gold" className="mt-2">{roleLabel(user.role)}</Badge>
          </div>
          {siteUrl && (
            <a role="menuitem" className="menu-item" href={siteUrl} target="_blank" rel="noopener noreferrer">View public site ↗</a>
          )}
          <Link role="menuitem" className="menu-item" href={paths.account}>My account</Link>
          <form action={logoutAction}>
            <button role="menuitem" type="submit" className="menu-item menu-item-danger">Sign out</button>
          </form>
        </div>
      )}
    </div>
  );
}

export default function AdminLayout({ children, user }: AdminLayoutProps) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  // Resolve the public-site URL after mount (uses window when no env is set).
  const [siteUrl, setSiteUrl] = useState(CONFIGURED_SITE_URL);
  useEffect(() => { setSiteUrl(publicSiteUrl()); }, []);

  const sections = NAV_SECTIONS
    .map((sec) => ({ ...sec, tabs: tabsFor(user, sec.tabs) }))
    .filter((sec) => sec.tabs.length > 0);

  // The most specific matching tab wins (/settings/system over /settings).
  const activeTab = sections
    .flatMap((sec) => sec.tabs)
    .filter((t) => isActive(pathname, t.href))
    .sort((a, b) => b.href.length - a.href.length)[0];
  const current = sections.find((sec) => activeTab && sec.tabs.includes(activeTab));

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setDrawerOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Every page renders its own heading, so the top bar carries no title; on
  // detail pages it shows a breadcrumb trail back to the section instead.
  const crumbs = useMemo(() => {
    if (LANDING_PATHS.has(pathname)) return [];
    const segments = pathname.split('/').filter(Boolean);
    return segments.map((seg, i) => {
      const path = '/' + segments.slice(0, i + 1).join('/');
      const navLabel = ALL_TABS.find((t) => t.href === path)?.label;
      const label =
        navLabel ??
        (seg.length > 24 ? seg.slice(0, 21) + '...' : seg.replace(/-/g, ' '));
      return { href: path, label, last: i === segments.length - 1 };
    });
  }, [pathname]);

  const brand = (
    <span className="brand">
      <span className="brand-mark" aria-hidden="true">W</span>
      <span className="min-w-0">
        <span className="brand-name">World Direct Link</span>
        <span className="brand-sub">Admin Console</span>
      </span>
    </span>
  );

  const nav = (
    <nav className="side-nav" aria-label="Main navigation">
      {sections.map((sec) => (
        <Link key={sec.label} href={sec.tabs[0].href} aria-current={sec === current ? 'page' : undefined} className="side-link">
          <Icon name={sec.icon} />
          {sec.label}
        </Link>
      ))}
    </nav>
  );

  // The current section's pages: in the top bar on a wide screen, above the page on a narrow one.
  const showTabs = current && current.tabs.length > 1 && LANDING_PATHS.has(pathname);
  const sectionTabs = (className: string) =>
    showTabs && (
      <LinkTabs
        label={`${current.label} sections`}
        className={className}
        items={current.tabs}
        current={activeTab?.href}
      />
    );

  return (
    <div className="shell">
      <a href="#admin-main" className="skip-link">Skip to content</a>

      <aside className="on-dark sidebar sidebar-desktop" aria-label="Admin navigation">
        <div className="sidebar-head">{brand}</div>
        {nav}
      </aside>

      {drawerOpen && (
        <>
          <div className="backdrop lg:hidden" onClick={() => setDrawerOpen(false)} aria-hidden="true" />
          <aside className="on-dark sidebar sidebar-drawer" aria-modal="true" role="dialog" aria-label="Admin menu">
            <div className="sidebar-head">
              {brand}
              <button type="button" autoFocus className="btn btn-quiet btn-icon" onClick={() => setDrawerOpen(false)} aria-label="Close menu">
                <Icon name="close" />
              </button>
            </div>
            {nav}
          </aside>
        </>
      )}

      <header className="topbar">
        <button type="button" className="btn btn-secondary btn-icon lg:hidden" onClick={() => setDrawerOpen(true)} aria-label="Open menu" aria-expanded={drawerOpen}>
          <Icon name="menu" />
        </button>
        <span className="truncate font-semibold lg:hidden">World Direct Link</span>
        {sectionTabs('hidden lg:flex')}
        {crumbs.length > 0 && (
          <nav className="hidden min-w-0 flex-wrap items-center gap-1.5 text-sm sm:flex" aria-label="Breadcrumb">
            {crumbs.map((c, i) => (
              <span key={c.href} className="flex items-center gap-1.5 capitalize">
                {i > 0 && <span className="text-muted" aria-hidden="true">/</span>}
                {c.last ? (
                  <span aria-current="page" className="font-medium">{c.label}</span>
                ) : (
                  <Link href={c.href} className="text-muted hover:text-navy hover:underline">{c.label}</Link>
                )}
              </span>
            ))}
          </nav>
        )}
        <AccountMenu user={user} siteUrl={siteUrl} />
      </header>

      <main id="admin-main" className="content">
        <div className="max-w-[1200px]">
          {sectionTabs('-mt-2 mb-5 border-b lg:hidden')}
          {children}
        </div>
      </main>
    </div>
  );
}
