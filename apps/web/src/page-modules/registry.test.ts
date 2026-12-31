import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { BUILT_IN_PAGES } from '@wdlc/shared/pages/built-in';
import { defaultDocument } from '@wdlc/shared/pages/defaults';
import { PAGE_MODULE_LIST } from '@wdlc/shared/pages/modules';
import { RESERVED_PATHS } from '@wdlc/shared/pages/paths';
import { PAGE_TOKENS } from '@wdlc/shared/pages/tokens';
import { REGION_PAGES } from '@/lib/regions';
import { pageTokenValues } from '@/lib/page-tokens';
import { routes } from '@/lib/routes';

// The module files import React components, which a node test cannot load, so
// their keys are read from the source: registry.tsx and each map it spreads.
const source = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8');
const keysIn = (file: string) => Array.from(source(file).matchAll(/^\s+'([^']+)':\s+\w+,$/gm), (m) => m[1]);
const registry = source('./registry.tsx');
const spread = Array.from(registry.matchAll(/^\s+\.\.\.(\w+),$/gm), (m) => m[1]);
const mapFiles = Array.from(registry.matchAll(/^import \{ ([^}]+) \} from '(\.\/\w+)';$/gm), (m) => ({ names: m[1].split(',').map((n) => n.replace('type ', '').trim()), file: `${m[2]}.tsx` }));
const registryKeys = [...keysIn('./registry.tsx'), ...mapFiles.filter((f) => f.names.some((n) => spread.includes(n))).flatMap((f) => keysIn(f.file))];

describe('module registry', () => {
  it('spreads every map it imports', () => {
    const imported = mapFiles.flatMap((f) => f.names).filter((n) => n.endsWith('_MODULES'));
    expect(imported.length).toBeGreaterThan(3);
    expect([...spread].sort()).toEqual([...imported].sort());
  });

  it('has a component for every module the builder can place, and no others', () => {
    expect(registryKeys.length).toBeGreaterThan(2);
    expect([...registryKeys].sort()).toEqual(PAGE_MODULE_LIST.map((m) => m.key).sort());
  });
});

describe('dynamic values', () => {
  it('has a value for every name the builder offers', () => {
    const values = pageTokenValues('2026-06-20');
    expect(Object.keys(values).sort()).toEqual(PAGE_TOKENS.map((t) => t.name).sort());
    for (const [name, value] of Object.entries(values)) expect(value, name).not.toBe('');
    expect(values['page.effectiveDate']).toBe('June 20, 2026');
    expect(pageTokenValues()['page.effectiveDate']).toBe('');
  });
});

describe('default documents', () => {
  const paths: string[] = Object.values(routes).map((r) => r.path);
  const sendMoney = routes.sendMoney.path;
  const isGenerated = (path: string) => path.startsWith(`${sendMoney}/`) && (path.slice(sendMoney.length + 1) in REGION_PAGES || /^usa-to-[a-z0-9-]+$/.test(path.slice(sendMoney.length + 1)));
  const hrefs = (value: unknown): string[] => {
    if (typeof value === 'string') return Array.from(value.matchAll(/href="([^"]+)"/g), (m) => m[1]);
    if (Array.isArray(value)) return value.flatMap(hrefs);
    if (!value || typeof value !== 'object') return [];
    return Object.entries(value).flatMap(([key, v]) => (key === 'href' && typeof v === 'string' ? [v] : hrefs(v)));
  };

  it.each(BUILT_IN_PAGES.map((p) => p.key))('%s links only to pages that exist', (key) => {
    for (const href of hrefs(defaultDocument(key))) {
      if (!href.startsWith('/')) continue;
      const path = href.split(/[?#]/)[0];
      expect(paths.includes(path) || isGenerated(path), `${key} links to ${href}`).toBe(true);
    }
  });
});

describe('addresses kept from console-made pages', () => {
  it('cover every old address next.config.mjs redirects from under the two sites', () => {
    const config = source('../../next.config.mjs');
    const redirected = Array.from(config.matchAll(/P\(\s*[`']((?:\/us|\/company)\/[^`']+)[`']/g), (m) => m[1])
      .map((s) => s.replace(/\/:[a-z]+\+$/, '/').replace(/\/:[a-z]+\(.*$/, '/'))
      .filter((s) => !s.includes('$'));
    expect(redirected.length).toBeGreaterThan(5);
    for (const sourcePath of redirected) {
      const covered = RESERVED_PATHS.some((r) => (r.endsWith('/') ? sourcePath.startsWith(r) || `${sourcePath}/` === r : r === sourcePath));
      expect(covered, `${sourcePath} is redirected but a console page could take it`).toBe(true);
    }
  });
});
