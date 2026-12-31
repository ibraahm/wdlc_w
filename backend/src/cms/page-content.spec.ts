import { BadRequestException } from '@nestjs/common';
import { cleanPageBlocks, safePageUrl, sanitizePageHtml } from './page-content';

describe('sanitizePageHtml', () => {
  it('drops scripts, handlers and unknown tags, keeping the words', () => {
    expect(sanitizePageHtml('<p onclick="x()">Hi<script>alert(1)</script><iframe src="//e"></iframe></p>')).toBe('<p>Hi</p>');
  });

  it('opens a web link in a new tab and leaves a site link alone', () => {
    expect(sanitizePageHtml('<a href="https://example.com" onclick="x()">out</a>')).toBe(
      '<a href="https://example.com" target="_blank" rel="noopener noreferrer">out</a>',
    );
    expect(sanitizePageHtml('<a href="/us/privacy" target="_blank">in</a>')).toBe('<a href="/us/privacy">in</a>');
  });

  it('keeps mail, phone and dynamic-value links', () => {
    expect(sanitizePageHtml('<a href="mailto:{{company.email}}">{{company.email}}</a>')).toBe(
      '<a href="mailto:{{company.email}}">{{company.email}}</a>',
    );
    expect(sanitizePageHtml('<a href="tel:{{company.tollFree}}">call</a>')).toBe('<a href="tel:{{company.tollFree}}">call</a>');
  });

  it.each(['javascript:alert(1)', 'data:text/html,x', '//evil.example/x', 'vbscript:x'])('removes the address from a link to %s', (href) => {
    expect(sanitizePageHtml(`<a href="${href}">x</a>`)).toBe('<a>x</a>');
  });
});

describe('safePageUrl', () => {
  it.each(['/us/find-an-agent', '#rights', 'https://example.com/a?b=1', 'mailto:a@example.com', 'tel:800-939-7185', '{{company.nmlsUrl}}'])(
    'keeps %s',
    (url) => expect(safePageUrl(url)).toBe(url),
  );

  it.each(['javascript:alert(1)', 'data:image/png;base64,AAAA', '//evil.example', 'us/relative', 'https://a.example/"onload="x', ''])(
    'empties %p',
    (url) => expect(safePageUrl(url)).toBe(''),
  );
});

describe('cleanPageBlocks', () => {
  const hero = { id: 'h1', type: 'hero', title: 'Holiday <hours>' };

  it('leaves plain text as typed: the site escapes it when it draws it', () => {
    expect(cleanPageBlocks([hero])).toEqual([hero]);
  });

  it('cleans the fields the site renders as HTML, at any depth', () => {
    const [section] = cleanPageBlocks([
      {
        id: 's1', type: 'section', layout: 'one',
        columns: [[
          { id: 'w1', type: 'text', html: '<p>Hi<img src=x onerror=alert(1)></p>' },
          { id: 'w2', type: 'checklist', items: ['<b>One</b><script>x</script>'] },
          { id: 'w3', type: 'accordion', items: [{ q: 'A <b>plain</b> question', a: '<p>Yes</p><style>x</style>' }] },
          { id: 'w4', type: 'buttons', items: [{ label: 'Go', href: 'javascript:alert(1)' }, { label: 'Ok', href: '/us' }] },
        ]],
      },
    ]) as unknown as { columns: Record<string, unknown>[][] }[];
    const [text, checklist, accordion, buttons] = section.columns[0];
    expect(text.html).toBe('<p>Hi</p>');
    expect(checklist.items).toEqual(['<b>One</b>']);
    expect(accordion.items).toEqual([{ q: 'A <b>plain</b> question', a: '<p>Yes</p>' }]);
    expect(buttons.items).toEqual([{ label: 'Go', href: '' }, { label: 'Ok', href: '/us' }]);
  });

  it('drops empty values', () => {
    expect(cleanPageBlocks([{ ...hero, subtitle: null, eyebrow: undefined }])).toEqual([hero]);
  });

  it.each([
    ['is not a list', { id: 'a', type: 'hero' }],
    ['has a block without an id', [{ type: 'hero' }]],
    ['has a block that is not an object', ['hero']],
    ['repeats an id', [hero, hero]],
    ['repeats an id between a block and a widget', [hero, { id: 's', type: 'section', columns: [[{ id: 'h1', type: 'text', html: '' }]] }]],
    ['has a section without columns', [{ id: 's', type: 'section' }]],
    ['has an id that is not a plain name', [{ id: 'a"><script>', type: 'hero' }]],
    ['has an anchor that is not a plain name', [{ ...hero, anchor: 'x y' }]],
    ['has a field name that is not a plain word', [{ ...hero, 'on-click': 'x' }]],
    ['has a text that is too long', [{ ...hero, title: 'x'.repeat(4_001) }]],
    ['has a list that is too long', Array.from({ length: 201 }, (_, i) => ({ id: `b${i}`, type: 'hero' }))],
  ])('rejects a page that %s', (_why, input) => {
    expect(() => cleanPageBlocks(input)).toThrow(BadRequestException);
  });

  it('rejects a prototype key rather than copying it', () => {
    const input = JSON.parse('[{"id":"a","type":"hero","__proto__":{"polluted":true}}]');
    expect(() => cleanPageBlocks(input)).toThrow(BadRequestException);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('rejects a page that is too large as a whole', () => {
    const big = Array.from({ length: 5 }, (_, i) => ({ id: `t${i}`, type: 'section', columns: [[{ id: `w${i}`, type: 'text', html: 'x'.repeat(100_000) }]] }));
    expect(() => cleanPageBlocks(big)).toThrow(/too large/);
  });
});
