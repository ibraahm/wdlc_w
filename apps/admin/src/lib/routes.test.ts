import { describe, expect, it } from 'vitest';
import {
  NAV_SECTIONS, PROTECTED_PREFIXES, SIGNED_OUT_PATHS, applicationPath, archivedApplicationsPath, auditPath,
  isActive, isRegionalOfficesQuery, newLocationPath, paths, readApplicationsQuery, readLocationPrefill,
  readSubmissionsView, regionalOfficesPath, searchResultPath, submissionsPath, tellerApplicationsPath,
  type LocationPrefill,
} from './routes';

/** What a page receives as `searchParams` for a console link. */
const searchParamsOf = (href: string) => Object.fromEntries(new URL(href, 'http://admin.test').searchParams);
const pathOf = (href: string) => new URL(href, 'http://admin.test').pathname;

describe('applications links', () => {
  it('opens one application', () => {
    const href = applicationPath('app_42');
    expect(pathOf(href)).toBe(paths.applications);
    expect(readApplicationsQuery(searchParamsOf(href))).toEqual({ expandedId: 'app_42', archived: false, tellers: false });
  });

  it('opens the archived list', () => {
    expect(readApplicationsQuery(searchParamsOf(archivedApplicationsPath))).toEqual({ expandedId: undefined, archived: true, tellers: false });
  });

  it('opens the teller list', () => {
    expect(readApplicationsQuery(searchParamsOf(tellerApplicationsPath))).toEqual({ expandedId: undefined, archived: false, tellers: true });
  });

  it('reads the bare path as the active agent queue', () => {
    expect(readApplicationsQuery(searchParamsOf(paths.applications))).toEqual({ expandedId: undefined, archived: false, tellers: false });
    expect(readApplicationsQuery(undefined)).toEqual({ expandedId: undefined, archived: false, tellers: false });
  });
});

describe('branches links', () => {
  it('opens the regional offices view only from its own link', () => {
    expect(pathOf(regionalOfficesPath)).toBe(paths.branches);
    expect(isRegionalOfficesQuery(searchParamsOf(regionalOfficesPath))).toBe(true);
    expect(isRegionalOfficesQuery(searchParamsOf(paths.branches))).toBe(false);
  });
});

describe('submissions links', () => {
  it.each(['open', 'closed', 'archived'] as const)('round-trips the %s view', (view) => {
    const href = submissionsPath(view);
    expect(pathOf(href)).toBe(paths.submissions);
    expect(readSubmissionsView(searchParamsOf(href))).toBe(view);
  });

  it('keeps the open inbox on the bare path and treats an unknown view as open', () => {
    expect(submissionsPath('open')).toBe(paths.submissions);
    expect(readSubmissionsView({ view: 'nonsense' })).toBe('open');
  });
});

describe('new-location link', () => {
  const prefill: LocationPrefill = {
    businessName: 'Hodan & Sons #2',
    addressLine: '12 Main St, Suite 4/B',
    city: 'St. Cloud',
    state: 'MN',
    zip: '56301',
    country: 'USA',
    phone: '+1 (320) 555-0100',
  };

  it('carries every field through the query string unchanged', () => {
    const href = newLocationPath(prefill);
    expect(pathOf(href)).toBe(paths.locations);
    expect(readLocationPrefill(new URL(href, 'http://admin.test').searchParams)).toEqual(prefill);
  });

  it('defaults a missing country to USA and reads no prefill from the bare page', () => {
    const href = newLocationPath({ ...prefill, country: '' });
    expect(readLocationPrefill(new URL(href, 'http://admin.test').searchParams)?.country).toBe('USA');
    expect(readLocationPrefill(new URLSearchParams())).toBeNull();
  });
});

describe('audit link', () => {
  it('is the bare page without filters and carries them otherwise', () => {
    expect(auditPath(new URLSearchParams())).toBe(paths.audit);
    const href = auditPath(new URLSearchParams({ action: 'setting.set', page: '2' }));
    expect(pathOf(href)).toBe(paths.audit);
    expect(searchParamsOf(href)).toEqual({ action: 'setting.set', page: '2' });
  });
});

describe('global search results', () => {
  it('opens the application itself', () => {
    expect(readApplicationsQuery(searchParamsOf(searchResultPath({ type: 'Application', id: 'a1' }))).expandedId).toBe('a1');
  });

  it('opens the agent profile for a DD file', () => {
    expect(searchResultPath({ type: 'DD file', id: 'dd9' })).toBe(`${paths.agentProfile}/dd9`);
  });

  it('opens the list a branch staff member or teller application is on', () => {
    expect(searchResultPath({ type: 'Branch staff', id: 'u1' })).toBe(paths.branches);
    expect(readApplicationsQuery(searchParamsOf(searchResultPath({ type: 'Teller app', id: 't1' }))).tellers).toBe(true);
  });
});

describe('guarded prefixes', () => {
  const guarded = (pathname: string) => PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  it('cover every tab, the detail pages and the account page', () => {
    for (const tab of NAV_SECTIONS.flatMap((s) => s.tabs)) expect(guarded(tab.href), tab.href).toBe(true);
    for (const path of [paths.account, `${paths.agentProfile}/x`, `${paths.dd}/x`]) expect(guarded(path), path).toBe(true);
  });

  it('leave the signed-out pages open', () => {
    for (const path of SIGNED_OUT_PATHS) expect(guarded(path), path).toBe(false);
  });
});

describe('isActive', () => {
  it('matches the page and pages beneath it, not a longer sibling name', () => {
    expect(isActive('/settings', '/settings')).toBe(true);
    expect(isActive('/settings/system', '/settings')).toBe(true);
    expect(isActive('/settings-old', '/settings')).toBe(false);
  });
});
