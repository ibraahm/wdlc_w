import { describe, expect, it } from 'vitest';
import {
  NAV_SECTIONS, PROTECTED_PREFIXES, SIGNED_OUT_PATHS, auditPath, isActive, paths, readSubmissionsView, submissionsPath,
} from './routes';

/** What a page receives as `searchParams` for a console link. */
const searchParamsOf = (href: string) => Object.fromEntries(new URL(href, 'http://admin.test').searchParams);
const pathOf = (href: string) => new URL(href, 'http://admin.test').pathname;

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

describe('audit link', () => {
  it('is the bare page without filters and carries them otherwise', () => {
    expect(auditPath(new URLSearchParams())).toBe(paths.audit);
    const href = auditPath(new URLSearchParams({ action: 'setting.set', page: '2' }));
    expect(pathOf(href)).toBe(paths.audit);
    expect(searchParamsOf(href)).toEqual({ action: 'setting.set', page: '2' });
  });
});

describe('guarded prefixes', () => {
  const guarded = (pathname: string) => PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  it('cover every tab and the account page', () => {
    for (const tab of NAV_SECTIONS.flatMap((s) => s.tabs)) expect(guarded(tab.href), tab.href).toBe(true);
    expect(guarded(paths.account)).toBe(true);
  });

  it('no longer cover the removed agent-operations pages', () => {
    for (const path of ['/applications', '/agent-dd', '/agent-dd/x', '/branches', '/agent-profile/x']) {
      expect(guarded(path), path).toBe(false);
    }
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
