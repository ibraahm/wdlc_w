import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ADMIN_ROLES, CAPABILITIES, ROLE_GROUPS, roleLabel } from './permissions';
import { NAV_SECTIONS, canOpen, landingPath, paths, tabsFor } from './routes';

const BACKEND_ROLES_FILE = fileURLToPath(new URL('../../../../backend/src/auth/admin-roles.ts', import.meta.url));

/**
 * Evaluates the backend's role file: it holds only constant declarations, so
 * with the type syntax stripped it runs as plain JavaScript.
 */
function backendRoleGroups(): Record<string, string[]> {
  const source = readFileSync(BACKEND_ROLES_FILE, 'utf8');
  if (/^\s*import\s/m.test(source)) throw new Error('admin-roles.ts gained imports; this test can no longer evaluate it');
  const js = source
    .replace(/^export type .*$/gm, '')
    .replace(/^type .*$/gm, '')
    .replace(/export const (\w+)(?::\s*\w+)?\s*=/g, 'exported.$1 =')
    .replace(/\s+as const/g, '');
  const names = Array.from(source.matchAll(/export const (\w+)/g), (m) => m[1]);
  const exported: Record<string, string[]> = {};
  new Function('exported', `with (exported) {\n${js}\n}`)(exported);
  expect(Object.keys(exported).sort()).toEqual([...names].sort());
  return exported;
}

describe('role groups mirror backend/src/auth/admin-roles.ts', () => {
  const { ADMIN_ROLES: backendRoles, ...backendGroups } = backendRoleGroups();

  it('lists the same roles', () => {
    expect([...ADMIN_ROLES]).toEqual(backendRoles);
  });

  it('defines exactly the backend groups', () => {
    expect(Object.keys(ROLE_GROUPS).sort()).toEqual(Object.keys(backendGroups).sort());
  });

  it.each(Object.keys(ROLE_GROUPS) as (keyof typeof ROLE_GROUPS)[])('%s has the backend role set', (name) => {
    expect([...ROLE_GROUPS[name]].sort()).toEqual([...backendGroups[name]].sort());
  });

  it('builds every capability from one of those groups', () => {
    const groups = Object.values(ROLE_GROUPS) as readonly (readonly string[])[];
    for (const [capability, roles] of Object.entries(CAPABILITIES)) {
      expect(groups, capability).toContain(roles);
    }
  });
});

describe('menu', () => {
  const tabs = NAV_SECTIONS.flatMap((s) => s.tabs);
  const labelsFor = (role: string) => tabsFor({ role }, tabs).map((t) => t.label);
  const EDITOR_TABS = ['Overview', 'Visitor Analytics', 'Submissions', 'News & Press', 'Agent Locations', 'Network Map', 'Partners', 'Menus'];

  it('every tab requires a defined capability', () => {
    for (const tab of tabs) expect(Object.keys(CAPABILITIES), tab.href).toContain(tab.requires);
  });

  it('shows an Editor the dashboard, the inbox and the website pages', () => {
    expect(labelsFor('EDITOR')).toEqual(EDITOR_TABS);
  });

  it('shows an Administrator those plus settings, users and the audit log', () => {
    expect(labelsFor('SUPER_ADMIN')).toEqual([...EDITOR_TABS, 'Website', 'System', 'Users', 'Audit Log']);
  });

  it('keeps settings, users and the audit log from an Editor', () => {
    for (const href of [paths.settings, paths.systemSettings, paths.users, paths.audit]) {
      expect(canOpen({ role: 'EDITOR' }, href), href).toBe(false);
      expect(canOpen({ role: 'SUPER_ADMIN' }, href), href).toBe(true);
    }
  });

  it.each(ADMIN_ROLES)('%s lands on the dashboard, which it may open', (role) => {
    const user = { role };
    expect(landingPath(user)).toBe(paths.dashboard);
    expect(canOpen(user, landingPath(user))).toBe(true);
  });

  it.each(['AUDITOR', 'REGIONAL_OFFICER', 'NOT_A_ROLE'])('sends the retired or unknown role %s to the account page and shows it no tabs', (role) => {
    expect(landingPath({ role })).toBe(paths.account);
    expect(tabsFor({ role }, tabs)).toEqual([]);
  });

  it('sends a visitor without a session to the account page', () => {
    expect(landingPath(null)).toBe(paths.account);
  });

  it('refuses to answer for a path that is not a registered page', () => {
    expect(() => canOpen({ role: 'SUPER_ADMIN' }, '/no-such-page')).toThrow();
  });
});

describe('role labels', () => {
  it('names the two roles and still reads a retired stored role', () => {
    expect(roleLabel('SUPER_ADMIN')).toBe('Administrator');
    expect(roleLabel('EDITOR')).toBe('Editor');
    expect(roleLabel('COMPLIANCE_OFFICER')).toBe('Compliance Officer');
  });
});
