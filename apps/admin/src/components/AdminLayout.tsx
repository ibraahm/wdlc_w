'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { logoutAction } from '@/lib/actions';
import type { AdminUser } from '@/lib/api';
import GlobalSearch from './GlobalSearch';
import { roleLabel } from '@/lib/roles';

// `match` widens the active state to a whole section (e.g. every /training page).
type NavItem = { href: string; label: string; description: string; match?: string };
type NavGroup = { heading: string; items: NavItem[] };

const NAV_GROUPS: NavGroup[] = [
  {
    heading: 'Overview',
    items: [
      { href: '/dashboard', label: 'Dashboard', description: 'Attention queue and recent activity' },
      { href: '/analytics', label: 'Visitor Analytics', description: 'Web, portal, and admin traffic by country' },
    ],
  },
  {
    // The agent lifecycle: lead -> due diligence -> live branch, plus training.
    heading: 'Agents',
    items: [
      { href: '/applications', label: 'Applications', description: 'Review new agent leads' },
      { href: '/agent-dd', label: 'Due Diligence', description: 'Compliance files and review dates' },
      { href: '/branches', label: 'Active Agents', description: 'Live branches and their portal users' },
      { href: '/tellers', label: 'Teller Applications', description: 'Branch employee applications and credentialing' },
      { href: '/requests', label: 'Agent Requests', description: 'Risk assessments, location DD, and photo submissions' },
      { href: '/regional-offices', label: 'Regional Offices', description: 'Offices, their states, and assigned agents' },
      // One entry for the whole section; its pages are tabs inside it (see training/layout.tsx).
      { href: '/training/courses', match: '/training', label: 'Agent Training', description: 'Courses, assignments, compliance and reports' },
    ],
  },
  {
    // Everything that appears on the public website, plus its form inbox.
    heading: 'Website',
    items: [
      { href: '/news', label: 'News & Press', description: 'Newsroom and press release content' },
      { href: '/submissions', label: 'Submissions', description: 'Public website form inbox' },
      { href: '/agents', label: 'Agent Locations', description: 'Published public map locations' },
      { href: '/network', label: 'Network Map', description: 'Country payout coverage and methods' },
      { href: '/partners', label: 'Partners', description: 'Correspondent and partner network' },
      { href: '/navigation', label: 'Navigation Menu', description: 'Header, utility, and footer menus' },
    ],
  },
  {
    heading: 'Administration',
    items: [
      { href: '/settings', label: 'Settings', description: 'Site settings and operational defaults' },
      { href: '/users', label: 'Users', description: 'Admin users and access state' },
      { href: '/audit', label: 'Audit Log', description: 'Every change, who and when, exportable' },
    ],
  },
];

// Pages limited to specific roles (others won't see the nav item).
const ROLE_RESTRICTED_HREFS: Record<string, string[]> = {
  '/audit': ['SUPER_ADMIN', 'COMPLIANCE_OFFICER', 'AUDITOR'],
};

const ALL_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

// Section landing pages. Breadcrumbs only appear below these (detail pages),
// since on a landing page they would just repeat the page heading.
const TRAINING_TABS = ['courses', 'assignments', 'compliance', 'exceptions', 'certificate', 'resources', 'reports'];
const LANDING_PATHS = new Set([...ALL_ITEMS.map((i) => i.href), ...TRAINING_TABS.map((t) => `/training/${t}`)]);
const CRUMB_OVERRIDES: Record<string, { label: string; href: string }> = {
  '/training': { label: 'Training', href: '/training/courses' },
};

const NAV_OPEN_KEY = 'wdlc.admin.navOpen';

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

// Regional officers get a reduced, region-scoped menu. Their only Training page
// is Reports, so the Training entry points there for them.
const OFFICER_HREFS = new Set(['/dashboard', '/applications', '/agent-dd', '/requests', '/training/courses', '/change-password']);
const OFFICER_HREF_OVERRIDES: Record<string, string> = { '/training/courses': '/training/reports' };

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

  const baseGroups: NavGroup[] = user.role === 'REGIONAL_OFFICER'
    ? NAV_GROUPS.map((g) => ({
        ...g,
        items: g.items
          .filter((i) => OFFICER_HREFS.has(i.href))
          .map((i) => ({ ...i, href: OFFICER_HREF_OVERRIDES[i.href] ?? i.href })),
      })).filter((g) => g.items.length > 0)
    : NAV_GROUPS;
  // Drop role-restricted items the current user can't open.
  const navGroups: NavGroup[] = baseGroups
    .map((g) => ({
      ...g,
      items: g.items.filter((i) => !ROLE_RESTRICTED_HREFS[i.href] || ROLE_RESTRICTED_HREFS[i.href].includes(user.role)),
    }))
    .filter((g) => g.items.length > 0);

  function isActive(item: NavItem | string) {
    const base = typeof item === 'string' ? item : (item.match ?? item.href);
    return pathname === base || pathname.startsWith(base + '/');
  }

  // Collapsible nav groups. The section you're in always opens, and whatever
  // else you opened is remembered across pages and visits.
  const autoOpen = navGroups.find((g) => g.items.some((i) => isActive(i)))?.heading ?? null;
  const [openGroups, setOpenGroups] = useState<Set<string>>(() => new Set(autoOpen ? [autoOpen] : []));
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(NAV_OPEN_KEY) ?? '[]') as string[];
      if (saved.length) setOpenGroups((prev) => new Set(Array.from(prev).concat(saved)));
    } catch { /* storage unavailable - fall back to the active group only */ }
  }, []);
  function toggleGroup(heading: string) {
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(heading)) next.delete(heading); else next.add(heading);
      try { localStorage.setItem(NAV_OPEN_KEY, JSON.stringify(Array.from(next))); } catch { /* ignore */ }
      return next;
    });
  }
  useEffect(() => {
    if (autoOpen) {
      setOpenGroups((prev) => (prev.has(autoOpen) ? prev : new Set(prev).add(autoOpen)));
    }
  }, [autoOpen]);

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
      const override = CRUMB_OVERRIDES[path];
      const navLabel = ALL_ITEMS.find((it) => it.href === path)?.label;
      const label =
        override?.label ??
        navLabel ??
        (seg === 'new'
          ? 'New'
          : seg.length > 24
            ? seg.slice(0, 21) + '...'
            : seg.replace(/-/g, ' '));
      return { href: override?.href ?? path, label, last: i === segments.length - 1 };
    });
  }, [pathname]);

  const renderNav = () => (
    <nav className="admin-nav" aria-label="Main navigation">
      {navGroups.map((group) => {
        const open = openGroups.has(group.heading);
        const hasActive = group.items.some((i) => isActive(i));
        return (
          <div key={group.heading} className="admin-nav-group">
            <button
              type="button"
              className="admin-nav-heading"
              aria-expanded={open}
              onClick={() => toggleGroup(group.heading)}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, width: '100%', background: 'none', border: 0, cursor: 'pointer', textAlign: 'left' }}
            >
              <span>{group.heading}{!open && hasActive ? ' •' : ''}</span>
              <span aria-hidden="true" style={{ opacity: 0.55, fontSize: '0.7em', transition: 'transform .15s ease', transform: open ? 'rotate(90deg)' : 'none' }}>▶</span>
            </button>
            {open && group.items.map((item) => {
              const active = isActive(item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  aria-label={`${item.label}: ${item.description}`}
                  className={`admin-nav-link ${active ? 'is-active' : ''}`}
                >
                  <span className="admin-nav-indicator" aria-hidden="true" />
                  <span className="admin-nav-copy">
                    <span className="admin-nav-label">{item.label}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="admin-layout">
      <a href="#admin-main" className="admin-skip-link">Skip to content</a>

      <aside className="admin-sidebar" aria-label="Admin navigation">
        <div className="admin-sidebar-brand">
          <div>
            <span className="admin-sidebar-brand-name">World Direct Link</span>
            <span className="admin-sidebar-brand-sub">Admin Console</span>
          </div>
        </div>
        {renderNav()}
      </aside>

      {drawerOpen && (
        <>
          <div
            className="admin-drawer-backdrop is-open"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside
            className="admin-drawer is-open"
            aria-modal="true"
            role="dialog"
            aria-label="Admin menu"
          >
            <div className="admin-sidebar-brand">
              <div>
                <span className="admin-sidebar-brand-name">World Direct Link</span>
                <span className="admin-sidebar-brand-sub">Admin Console</span>
              </div>
              <button
                type="button"
                className="admin-drawer-close"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
              >
                ✕
              </button>
            </div>
            {renderNav()}
          </aside>
        </>
      )}

      <div className="admin-main-area">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              type="button"
              className="admin-hamburger"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              aria-expanded={drawerOpen}
            >
              Menu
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
