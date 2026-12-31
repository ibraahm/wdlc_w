import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { PAGE_STATUSES, PAGE_TITLE_MAX, SEO_DESCRIPTION_MAX, SEO_TITLE_MAX } from '@wdlc/shared/pages/api';
import { BUILT_IN_PAGES } from '@wdlc/shared/pages/built-in';
import { PAGE_PATH_PATTERN } from '@wdlc/shared/pages/paths';

// The backend is a separate package and cannot import packages/shared, so the
// few page rules both sides must agree on are written twice. This reads the
// backend's copies from its source and fails when they differ.
const backend = (file: string) => readFileSync(fileURLToPath(new URL(`../../../../../backend/src/cms/${file}`, import.meta.url)), 'utf8');
const constant = (source: string, name: string) => {
  const match = source.match(new RegExp(`export const ${name}\\s*=\\s*([^;]+);`));
  if (!match) throw new Error(`${name} is no longer a plain constant in the backend`);
  return match[1].trim();
};

describe('page rules repeated in the backend', () => {
  const dto = backend('dto/page.dto.ts');
  const service = backend('page.service.ts');

  it('accepts the same addresses', () => {
    expect(constant(dto, 'PAGE_PATH_PATTERN')).toBe(String(PAGE_PATH_PATTERN));
  });

  it('allows the same lengths', () => {
    expect(Number(constant(dto, 'PAGE_TITLE_MAX'))).toBe(PAGE_TITLE_MAX);
    expect(Number(constant(dto, 'SEO_TITLE_MAX'))).toBe(SEO_TITLE_MAX);
    expect(Number(constant(dto, 'SEO_DESCRIPTION_MAX'))).toBe(SEO_DESCRIPTION_MAX);
  });

  it('knows the same statuses', () => {
    expect(JSON.parse(constant(service, 'PAGE_STATUSES').replace(/\s+as const$/, '').replace(/'/g, '"'))).toEqual([...PAGE_STATUSES]);
  });

  it('keeps the same pages always on', () => {
    expect(JSON.parse(constant(service, 'ALWAYS_ON_PAGES').replace(/'/g, '"')).sort()).toEqual(BUILT_IN_PAGES.filter((p) => p.alwaysOn).map((p) => p.key).sort());
  });
});
