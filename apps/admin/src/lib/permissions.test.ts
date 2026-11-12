import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ADMIN_ROLES, CAPABILITIES, ROLE_GROUPS } from './permissions';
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

  it('every tab requires a defined capability', () => {
    for (const tab of tabs) expect(Object.keys(CAPABILITIES), tab.href).toContain(tab.requires);
  });

  it.each(ADMIN_ROLES)('%s lands on a page it may open', (role) => {
    const user = { role };
    const landing = landingPath(user);
    expect(canOpen(user, landing)).toBe(true);
    // A role with any tab at all starts on one of its tabs, never the account fallback.
    if (tabsFor(user, tabs).length > 0) expect(tabs.map((t) => t.href)).toContain(landing);
  });

  it('gives every role at least one tab', () => {
    for (const role of ADMIN_ROLES) expect(tabsFor({ role }, tabs), role).not.toHaveLength(0);
  });

  it('sends an unknown role to the account page and shows it no tabs', () => {
    expect(landingPath({ role: 'NOT_A_ROLE' })).toBe(paths.account);
    expect(landingPath(null)).toBe(paths.account);
    expect(tabsFor({ role: 'NOT_A_ROLE' }, tabs)).toEqual([]);
  });

  it('refuses to answer for a path that is not a registered page', () => {
    expect(() => canOpen({ role: 'SUPER_ADMIN' }, '/no-such-page')).toThrow();
  });
});
