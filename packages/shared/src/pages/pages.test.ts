import { describe, expect, it } from 'vitest';
import { pageState } from './api';
import { documentIds, documentModules, readDocument, type PageDocument } from './blocks';
import { BUILT_IN_PAGES } from './built-in';
import { DEFAULT_DOCUMENTS, defaultDocument } from './defaults';
import { PAGE_MODULE_LIST, WHOLE_PAGES, modulesFor, pageModule } from './modules';
import { PAGE_PATH_PATTERN, isReservedPath, pagePath, siteOfPath, slugOfPath, slugProblem, slugify } from './paths';
import { PAGE_TOKENS, fillTokens, tokensIn } from './tokens';

describe('readDocument', () => {
  it('reads blocks from JSON text or a parsed list, and nothing from anything else', () => {
    const blocks = [{ id: 'a', type: 'hero', title: 'T' }];
    expect(readDocument(JSON.stringify(blocks))).toEqual(blocks);
    expect(readDocument(blocks)).toEqual(blocks);
    for (const bad of [null, undefined, 'not json', '{"id":"a"}', 42]) expect(readDocument(bad)).toEqual([]);
  });

  it('skips what is not a block and gives a section the columns its layout needs', () => {
    const [section] = readDocument([
      'text', { type: 'hero' }, { id: 'x' },
      { id: 's', type: 'section', layout: 'three', columns: [[{ id: 'w', type: 'text', html: '' }, 'junk', { type: 'text' }]] },
    ]);
    expect(section).toMatchObject({ id: 's', layout: 'three' });
    expect((section as { columns: unknown[][] }).columns.map((c) => c.length)).toEqual([1, 0, 0]);
  });

  it('treats an unknown layout as one column', () => {
    const [section] = readDocument([{ id: 's', type: 'section', layout: 'zigzag', columns: 'nope' }]);
    expect(section).toMatchObject({ layout: 'one', columns: [[]] });
  });
});

describe('dynamic values', () => {
  const values = { 'company.tollFree': '800-939-7185', 'company.legalName': 'A & B <Corp>' };

  it('fills known names and leaves an unknown one as typed', () => {
    expect(fillTokens('Call {{company.tollFree}} or {{ company.tollFree }}.', values)).toBe('Call 800-939-7185 or 800-939-7185.');
    expect(fillTokens('{{company.missing}}', values)).toBe('{{company.missing}}');
    expect(fillTokens('No values here', values)).toBe('No values here');
  });

  it('escapes a value going into HTML, and only then', () => {
    expect(fillTokens('<b>{{company.legalName}}</b>', values, { html: true })).toBe('<b>A &amp; B &lt;Corp&gt;</b>');
    expect(fillTokens('{{company.legalName}}', values)).toBe('A & B <Corp>');
  });

  it('names each value once', () => {
    const names = PAGE_TOKENS.map((t) => t.name);
    expect(new Set(names).size).toBe(names.length);
  });
});

describe('page addresses', () => {
  it('makes an address from a title, keeping a slash as parent/child', () => {
    expect(slugify('Holiday Hours 2027!')).toBe('holiday-hours-2027');
    expect(slugify('  Agents / Training & Forms ')).toBe('agents/training-forms');
    expect(slugify('Café Été')).toBe('cafe-ete');
    expect(slugify('///')).toBe('');
  });

  it('knows which site a path belongs to', () => {
    expect(siteOfPath('/us')).toBe('us');
    expect(siteOfPath('/company/about')).toBe('company');
    expect(siteOfPath('/users')).toBeNull();
    expect(slugOfPath('/us/agents/training')).toBe('agents/training');
    expect(slugOfPath('/us')).toBe('');
  });

  it('accepts a free address and says what is wrong with any other', () => {
    const taken = ['/us/holiday-hours'];
    expect(slugProblem('us', 'ramadan-hours', taken)).toBe('');
    expect(slugProblem('us', 'a/b/c', taken)).toBe('');
    expect(slugProblem('company', 'holiday-hours', taken)).toBe('');
    expect(slugProblem('us', '', taken)).toMatch(/Give the page/);
    expect(slugProblem('us', 'holiday-hours', taken)).toMatch(/already/);
    expect(slugProblem('us', 'Holiday Hours', taken)).toMatch(/lowercase/);
    expect(slugProblem('us', 'a/b/c/d', taken)).toMatch(/three levels/);
    expect(slugProblem('us', 'send-money/usa-to-kenya', taken)).toMatch(/built in code/);
    expect(slugProblem('company', 'news/anything', taken)).toMatch(/built in code/);
  });

  it('reserves what is beneath a data-driven section, not the section page itself', () => {
    expect(isReservedPath('/us/send-money')).toBe(false);
    expect(isReservedPath('/us/send-money/usa-to-kenya')).toBe(true);
    expect(isReservedPath('/us/find-an-agent-near-me')).toBe(false);
  });

  it('accepts by pattern exactly the paths the two sites can hold', () => {
    for (const path of ['/us', '/company', '/us/a', '/us/a-b/c-d/e']) expect(path).toMatch(PAGE_PATH_PATTERN);
    for (const path of ['/', '/admin/x', '/us/', '/us/A', '/us/a_b', '/us/a/b/c/d', '/us//a', '/us/a-', 'us/a']) expect(path).not.toMatch(PAGE_PATH_PATTERN);
    expect(pagePath('company', 'a/b')).toBe('/company/a/b');
  });
});

describe('how a page reads in the console', () => {
  const now = Date.parse('2027-01-01T00:00:00Z');
  const page = (status: 'DRAFT' | 'PUBLISHED' | 'TRASH', publishAt: string | null = null, builtInKey: string | null = null) => ({ status, publishAt, builtInKey });

  it('distinguishes live, scheduled, draft, off and trash', () => {
    expect(pageState(page('PUBLISHED'), now)).toBe('live');
    expect(pageState(page('PUBLISHED', '2026-12-31T00:00:00Z'), now)).toBe('live');
    expect(pageState(page('PUBLISHED', '2027-02-01T00:00:00Z'), now)).toBe('scheduled');
    expect(pageState(page('DRAFT'), now)).toBe('draft');
    expect(pageState(page('DRAFT', null, 'trust'), now)).toBe('off');
    expect(pageState(page('TRASH'), now)).toBe('trash');
  });
});

describe('built-in pages and their default documents', () => {
  const tokenNames = new Set<string>(PAGE_TOKENS.map((t) => t.name));
  const strings = (value: unknown): string[] =>
    typeof value === 'string' ? [value] : Array.isArray(value) ? value.flatMap(strings) : value && typeof value === 'object' ? Object.values(value).flatMap(strings) : [];

  it('each have one key and one path', () => {
    for (const field of ['key', 'path'] as const) {
      const all = BUILT_IN_PAGES.map((p) => p[field]);
      expect(all.filter((v, i) => all.indexOf(v) !== i), field).toEqual([]);
    }
  });

  it('each have a document, with an id of its own on every block and widget', () => {
    for (const page of BUILT_IN_PAGES) {
      const doc = defaultDocument(page.key);
      expect(doc.length, page.key).toBeGreaterThan(0);
      const ids = documentIds(doc);
      expect(ids.filter((id, i) => ids.indexOf(id) !== i), page.key).toEqual([]);
    }
    // Each page is either split into blocks or still one coded piece, never both and never neither.
    expect(Object.keys(DEFAULT_DOCUMENTS).sort()).toEqual(BUILT_IN_PAGES.map((p) => p.key).sort());
    for (const key of WHOLE_PAGES) expect(defaultDocument(key), key).toEqual([{ id: 'body', type: 'module', module: `${key}.body` }]);
    expect(defaultDocument('no-such-page')).toEqual([]);
  });

  it('survive a round trip through storage unchanged', () => {
    for (const page of BUILT_IN_PAGES) expect(readDocument(JSON.stringify(defaultDocument(page.key))), page.key).toEqual(defaultDocument(page.key));
  });

  it('place only modules that exist and that the page may use', () => {
    for (const page of BUILT_IN_PAGES) {
      const allowed = modulesFor(page.key).map((m) => m.key);
      for (const key of documentModules(defaultDocument(page.key))) expect(allowed, `${page.key} places ${key}`).toContain(key);
    }
  });

  it('use only dynamic values the site knows', () => {
    for (const page of BUILT_IN_PAGES) {
      const texts = [page.title, page.description, ...strings(defaultDocument(page.key) as PageDocument)];
      for (const name of texts.flatMap(tokensIn)) expect(tokenNames.has(name), `${page.key} uses {{${name}}}`).toBe(true);
    }
  });

  it('give every module one key, and each page-only module a page that exists', () => {
    const keys = PAGE_MODULE_LIST.map((m) => m.key);
    expect(keys.filter((k, i) => keys.indexOf(k) !== i)).toEqual([]);
    for (const m of PAGE_MODULE_LIST) if (m.page) expect(BUILT_IN_PAGES.some((p) => p.key === m.page), m.key).toBe(true);
    expect(pageModule('proof-bar')?.page).toBeUndefined();
    expect(modulesFor(null).every((m) => !m.page)).toBe(true);
  });
});
