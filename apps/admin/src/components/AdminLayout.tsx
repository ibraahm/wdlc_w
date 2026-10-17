'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { logoutAction } from '@/lib/actions';
import type { AdminUser } from '@/lib/api';
import GlobalSearch from './GlobalSearch';
import { roleLabel } from '@/lib/roles';

type NavItem = { href: string; label: string; icon: keyof typeof ICONS };
type NavGroup = { heading: string; items: NavItem[] };

// 24px line icons (stroke paths).
const ICONS = {
  dashboard: 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z',
  analytics: 'M4 20V10M10 20V4M16 20v-7M2 20h20',
  applications: 'M9 3h6v3H9zM8 5H5v16h14V5h-3M8 12h8M8 16h5',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4',
  store: 'M3 9l1.5-5h15L21 9M4 9v11h16V9M3 9h18M9 20v-6h6v6',
  people: 'M16 20v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 20v-1a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
  building: 'M4 21V5l8-3v19M12 8l8 3v10M2 21h20M8 9h.01M8 13h.01M8 17h.01M16 14h.01M16 18h.01',
  news: 'M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M8 9h5M8 13h5',
  inbox: 'M3 13h5l1.5 3h5L16 13h5M5 5h14l2 8v6H3v-6z',
  pin: 'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  menu: 'M4 6h16M4 12h16M4 18h16',
  settings: 'M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1M15 4v4M9 10v4M17 16v4',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 7v5l3 2',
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
const NAV_GROUPS: NavGroup[] = [
  {
    heading: 'Overview',
    items: [
      { href: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
      { href: '/analytics', label: 'Analytics', icon: 'analytics' },
    ],
  },
  {
    heading: 'Agents',
    items: [
      { href: '/applications', label: 'Applications', icon: 'applications' },
      { href: '/agent-dd', label: 'Due Diligence', icon: 'shield' },
      { href: '/branches', label: 'Active Agents', icon: 'store' },
      { href: '/tellers', label: 'Tellers', icon: 'people' },
      { href: '/regional-offices', label: 'Regional Offices', icon: 'building' },
    ],
  },
  {
    heading: 'Website',
    items: [
      { href: '/news', label: 'News & Press', icon: 'news' },
      { href: '/submissions', label: 'Submissions', icon: 'inbox' },
      { href: '/agents', label: 'Agent Locations', icon: 'pin' },
      { href: '/network', label: 'Network Map', icon: 'globe' },
      { href: '/partners', label: 'Partners', icon: 'link' },
      { href: '/navigation', label: 'Menus', icon: 'menu' },
    ],
  },
  {
    heading: 'Administration',
    items: [
      { href: '/settings', label: 'Settings', icon: 'settings' },
      { href: '/users', label: 'Users', icon: 'user' },
      { href: '/audit', label: 'Audit Log', icon: 'clock' },
    ],
  },
];

// Pages limited to specific roles (others won't see the nav item).
const ROLE_RESTRICTED_HREFS: Record<string, string[]> = {
  '/audit': ['SUPER_ADMIN', 'COMPLIANCE_OFFICER', 'AUDITOR'],
};
// Regional officers get a reduced, region-scoped menu.
const OFFICER_HREFS = new Set(['/dashboard', '/applications', '/agent-dd']);

const ALL_ITEMS = NAV_GROUPS.flatMap((g) => g.items);
// Breadcrumbs only appear below section landing pages (on a landing page they
// would just repeat the page heading).
const LANDING_PATHS = new Set(ALL_ITEMS.map((i) => i.href));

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
          <Link role="menuitem" className="admin-account-item" href="/change-password">Change password</Link>
          <form action={logoutAction}>
            <button role="menuitem" type="submit" className="admin-account-item is-danger">Sign out</button>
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
  const [siteUrl, setSiteUrl] = useState(process.env.NEXT_PUBLIC_WEB_URL || '');
  useEffect(() => { setSiteUrl(publicSiteUrl()); }, []);

  const navGroups: NavGroup[] = NAV_GROUPS
    .map((g) => ({
      ...g,
      items: g.items.filter((i) =>
        (user.role !== 'REGIONAL_OFFICER' || OFFICER_HREFS.has(i.href)) &&
        (!ROLE_RESTRICTED_HREFS[i.href] || ROLE_RESTRICTED_HREFS[i.href].includes(user.role))),
    }))
    .filter((g) => g.items.length > 0);

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/');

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
      const navLabel = ALL_ITEMS.find((it) => it.href === path)?.label;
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
      {navGroups.map((group) => (
        <div key={group.heading}>
          <div className="admin-nav-heading">{group.heading}</div>
          {group.items.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`admin-nav-link ${active ? 'is-active' : ''}`}
              >
                <Icon name={item.icon} />
                {item.label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );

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

        <main id="admin-main" className="admin-content">{children}</main>
      </div>
    </div>
  );
}
