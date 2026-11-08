'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { logoutAction } from '@/lib/actions';
import type { AdminUser } from '@/lib/api';
import GlobalSearch from './GlobalSearch';
import { roleLabel } from '@/lib/roles';

// The sidebar lists sections; a section's pages appear as tabs above the page.
type Tab = { href: string; label: string };
type Section = { label: string; icon: keyof typeof ICONS; tabs: Tab[] };

// 24px line icons (stroke paths).
const ICONS = {
  dashboard: 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z',
  store: 'M3 9l1.5-5h15L21 9M4 9v11h16V9M3 9h18M9 20v-6h6v6',
  inbox: 'M3 13h5l1.5 3h5L16 13h5M5 5h14l2 8v6H3v-6z',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3',
  menu: 'M4 6h16M4 12h16M4 18h16',
  settings: 'M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1M15 4v4M9 10v4M17 16v4',
  close: 'M6 6l12 12M18 6L6 18',
};

function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

// Agent Requests and Agent Training were fed by the agent portal, which is
// retired (see the archive/portal branch); their pages remain but are off the menu.
const SECTIONS: Section[] = [
  {
    label: 'Dashboard',
    icon: 'dashboard',
    tabs: [
      { href: '/dashboard', label: 'Overview' },
      { href: '/analytics', label: 'Visitor Analytics' },
    ],
  },
  {
    label: 'Agents',
    icon: 'store',
    tabs: [
      { href: '/applications', label: 'Applications' },
      { href: '/agent-dd', label: 'Due Diligence' },
      { href: '/branches', label: 'Active Agents' },
    ],
  },
  { label: 'Inbox', icon: 'inbox', tabs: [{ href: '/submissions', label: 'Submissions' }] },
  {
    label: 'Website',
    icon: 'globe',
    tabs: [
      { href: '/news', label: 'News & Press' },
      { href: '/agents', label: 'Agent Locations' },
      { href: '/network', label: 'Network Map' },
      { href: '/partners', label: 'Partners' },
      { href: '/navigation', label: 'Menus' },
    ],
  },
  {
    label: 'Settings',
    icon: 'settings',
    tabs: [
      { href: '/settings', label: 'Website' },
      { href: '/settings/applications', label: 'Applications' },
      { href: '/settings/system', label: 'System' },
      { href: '/users', label: 'Users' },
      { href: '/audit', label: 'Audit Log' },
    ],
  },
];

// Pages limited to specific roles (others won't see the tab).
const ROLE_RESTRICTED_HREFS: Record<string, string[]> = {
  '/audit': ['SUPER_ADMIN', 'COMPLIANCE_OFFICER', 'AUDITOR'],
  '/settings/system': ['SUPER_ADMIN'],
};
// Regional officers get a reduced, region-scoped menu.
const OFFICER_HREFS = new Set(['/dashboard', '/applications', '/agent-dd']);

const ALL_TABS = SECTIONS.flatMap((s) => s.tabs);
// Tabs and no breadcrumbs on these; breadcrumbs (no tabs) on pages below them.
const LANDING_PATHS = new Set([...ALL_TABS.map((t) => t.href), '/change-password']);

// Public website URL. Prefer the build-time env; otherwise derive it from the
// current host at runtime (strip a leading admin./secure./portal./www. label →
// the apex domain) so it never points at localhost in production.
function publicSiteUrl(): string {
  if (process.env.NEXT_PUBLIC_WEB_URL) return process.env.NEXT_PUBLIC_WEB_URL;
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
  maintenanceOn?: boolean;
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
  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) { if (!ref.current?.contains(e.target as Node)) setOpen(false); }
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') setOpen(false); }
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  return (
    <div className="admin-account" ref={ref}>
      <button type="button" className="admin-account-btn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <span className="admin-account-avatar" aria-hidden="true">{initials(user.name)}</span>
        <span className="admin-account-name">{user.name}</span>
        <span className="admin-account-caret" aria-hidden="true">▾</span>
      </button>
      {open && (
        <div className="admin-account-menu" role="menu">
          <div className="admin-account-head">
            <div className="admin-account-head-name">{user.name}</div>
            <div className="admin-account-head-email">{user.email}</div>
            <span className="admin-account-role">{roleLabel(user.role)}</span>
          </div>
          {siteUrl && (
            <a role="menuitem" className="admin-account-item" href={siteUrl} target="_blank" rel="noopener noreferrer">View public site ↗</a>
          )}
          <Link role="menuitem" className="admin-account-item" href="/change-password">My account</Link>
          <form action={logoutAction}>
            <button role="menuitem" type="submit" className="admin-account-item is-danger">Sign out</button>
          </form>
        </div>
      )}
    </div>
  );
}

export default function AdminLayout({ children, user, maintenanceOn = false }: AdminLayoutProps) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  // Resolve the public-site URL after mount (uses window when no env is set).
  const [siteUrl, setSiteUrl] = useState(process.env.NEXT_PUBLIC_WEB_URL || '');
  useEffect(() => { setSiteUrl(publicSiteUrl()); }, []);

  const sections = SECTIONS
    .map((sec) => ({
      ...sec,
      tabs: sec.tabs.filter((t) =>
        (user.role !== 'REGIONAL_OFFICER' || OFFICER_HREFS.has(t.href)) &&
        (!ROLE_RESTRICTED_HREFS[t.href] || ROLE_RESTRICTED_HREFS[t.href].includes(user.role))),
    }))
    .filter((sec) => sec.tabs.length > 0);

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/');
  // The most specific matching tab wins (/settings/system over /settings).
  const activeTab = sections
    .flatMap((sec) => sec.tabs)
    .filter((t) => isActive(t.href))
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
        (seg === 'new'
          ? 'New'
          : seg.length > 24
            ? seg.slice(0, 21) + '...'
            : seg.replace(/-/g, ' '));
      return { href: path, label, last: i === segments.length - 1 };
    });
  }, [pathname]);

  const brand = (
    <div className="admin-sidebar-brand-text">
      <span className="admin-sidebar-brand-name">World Direct Link</span>
      <span className="admin-sidebar-brand-sub">Admin Console</span>
    </div>
  );

  const nav = (
    <nav className="admin-nav" aria-label="Main navigation">
      {sections.map((sec) => {
        const active = sec === current;
        return (
          <Link
            key={sec.label}
            href={sec.tabs[0].href}
            aria-current={active ? 'page' : undefined}
            className={`admin-nav-link ${active ? 'is-active' : ''}`}
          >
            <Icon name={sec.icon} />
            {sec.label}
          </Link>
        );
      })}
    </nav>
  );

  const showTabs = current && current.tabs.length > 1 && LANDING_PATHS.has(pathname);

  return (
    <div className="admin-layout">
      <a href="#admin-main" className="admin-skip-link">Skip to content</a>

      <aside className="admin-sidebar" aria-label="Admin navigation">
        <div className="admin-sidebar-brand">
          <span className="admin-brand-mark" aria-hidden="true">WDL</span>
          {brand}
        </div>
        {nav}
      </aside>

      {drawerOpen && (
        <>
          <div className="admin-drawer-backdrop" onClick={() => setDrawerOpen(false)} aria-hidden="true" />
          <aside className="admin-drawer" aria-modal="true" role="dialog" aria-label="Admin menu">
            <div className="admin-sidebar-brand">
              {brand}
              <button type="button" className="admin-drawer-close" onClick={() => setDrawerOpen(false)} aria-label="Close menu">
                <Icon name="close" />
              </button>
            </div>
            {nav}
          </aside>
        </>
      )}

      <div className="admin-main-area">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button type="button" className="admin-hamburger" onClick={() => setDrawerOpen(true)} aria-label="Open menu" aria-expanded={drawerOpen}>
              <Icon name="menu" />
            </button>
            {crumbs.length > 0 && (
              <nav className="admin-breadcrumbs" aria-label="Breadcrumb">
                {crumbs.map((c) => (
                  <span key={c.href} className="admin-crumb">
                    {c.last ? (
                      <span aria-current="page" className="admin-crumb-current">{c.label}</span>
                    ) : (
                      <Link href={c.href}>{c.label}</Link>
                    )}
                  </span>
                ))}
              </nav>
            )}
          </div>
          <div className="admin-topbar-right">
            <GlobalSearch />
            <AccountMenu user={user} siteUrl={siteUrl} />
          </div>
        </header>

        {maintenanceOn && (
          <div role="status" className="admin-maint-banner">
            <span><strong>Maintenance mode is on.</strong> Visitors to the public website see the maintenance page.</span>
            {pathname !== '/settings' && <Link href="/settings">Manage</Link>}
          </div>
        )}
        <main id="admin-main" className="admin-content">
          {showTabs && (
            <nav className="admin-tabs" aria-label={`${current.label} sections`}>
              {current.tabs.map((t) => (
                <Link key={t.href} href={t.href} aria-current={t === activeTab ? 'page' : undefined} className="admin-tab">
                  {t.label}
                </Link>
              ))}
            </nav>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
