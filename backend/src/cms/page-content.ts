import { BadRequestException } from '@nestjs/common';
import sanitizeHtml from 'sanitize-html';

// A page's blocks arrive as JSON from the console's page builder and are later
// drawn by the public site, some of their fields as HTML. This is the security
// boundary between the two: whatever reaches the API - the console, or anyone
// holding an editor's session - is reduced to plain data with clean markup and
// safe links before it is stored. It checks shape and content, not meaning: the
// site ignores a block type it does not know.

/** Serialized size of one page's blocks. */
export const PAGE_CONTENT_MAX = 400_000;
const MAX_DEPTH = 7;
const MAX_ITEMS = 200;
const TEXT_MAX = 4_000;
const HTML_MAX = 120_000;

/** Keys whose text the site renders as HTML; so is a plain string inside an `items` list. */
const HTML_KEYS = new Set(['html', 'note', 'a', 'value', 'body']);
const URL_KEYS = new Set(['href', 'src']);
/** Keys that end up in element ids and lookups. */
const NAME_KEYS = new Set(['id', 'type', 'module', 'anchor']);
const NAME = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,79}$/;
const KEY = /^[A-Za-z][A-Za-z0-9]{0,39}$/;

const EXTERNAL = /^https?:\/\//i;

/** Rich text for a page: the news allowlist, with site-relative links left as ordinary links. */
export function sanitizePageHtml(dirty: string): string {
  if (!dirty) return '';
  return sanitizeHtml(dirty, {
    allowedTags: [
      'h2', 'h3', 'h4', 'p', 'br', 'hr',
      'ul', 'ol', 'li',
      'strong', 'b', 'em', 'i', 'u', 'small', 'sup', 'sub',
      'blockquote', 'a', 'span', 'address',
      'table', 'thead', 'tbody', 'tr', 'th', 'td',
    ],
    allowedAttributes: { a: ['href', 'target', 'rel'] },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attribs) => {
        const href = attribs.href ?? '';
        const kept: Record<string, string> = EXTERNAL.test(href) ? { href, target: '_blank', rel: 'noopener noreferrer' } : { href };
        return { tagName, attribs: kept };
      },
    },
    disallowedTagsMode: 'discard',
  });
}

/**
 * A link or image address the site may use: a path on the site, an anchor, a
 * web, mail or phone link, or a dynamic value on its own. Anything else
 * (javascript:, data:, a bare word) becomes ''.
 */
export function safePageUrl(input: string): string {
  const url = input.trim();
  if (!url || url.length > 2_000 || /[\s<>"'`\\]/.test(url)) return '';
  if (/^\/(?!\/)/.test(url) || url.startsWith('#')) return url;
  if (/^(https?:\/\/|mailto:|tel:)/i.test(url)) return url;
  if (/^\{\{[a-zA-Z.]+\}\}$/.test(url)) return url;
  return '';
}

const bad = (why: string): never => {
  throw new BadRequestException(`Page content rejected: ${why}`);
};

function cleanString(key: string, value: string, inItems: boolean): string {
  if (NAME_KEYS.has(key)) return NAME.test(value) ? value : bad(`"${key}" must be a short name of letters, numbers, dots and hyphens`);
  if (URL_KEYS.has(key)) return safePageUrl(value);
  if (HTML_KEYS.has(key) || inItems) {
    if (value.length > HTML_MAX) bad('a text is too long');
    return sanitizePageHtml(value);
  }
  if (value.length > TEXT_MAX) bad(`"${key}" is too long`);
  return value;
}

function clean(value: unknown, key: string, depth: number, inItems: boolean): unknown {
  if (depth > MAX_DEPTH) bad('nested too deeply');
  if (typeof value === 'string') return cleanString(key, value, inItems);
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : bad('a number is not finite');
  if (value === null || value === undefined) return undefined;
  if (Array.isArray(value)) {
    if (value.length > MAX_ITEMS) bad('a list is too long');
    return value.map((item) => clean(item, key, depth + 1, key === 'items')).filter((item) => item !== undefined);
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (!KEY.test(k)) bad('an unexpected field name');
      const cleaned = clean(v, k, depth + 1, false);
      if (cleaned !== undefined) out[k] = cleaned;
    }
    return out;
  }
  return bad('an unexpected value');
}

type Node = { id?: unknown; type?: unknown; columns?: unknown };

/**
 * The blocks to store: every text cleaned for how the site renders it. Throws
 * a 400 when the document is not a list of blocks, each with its own id and a
 * type, or is too large.
 */
export function cleanPageBlocks(input: unknown): Record<string, unknown>[] {
  if (!Array.isArray(input)) bad('the page must be a list of blocks');
  const blocks = clean(input, 'blocks', 0, false) as Node[];

  const seen = new Set<string>();
  const check = (node: Node, what: string) => {
    if (typeof node !== 'object' || node === null || Array.isArray(node)) bad(`${what} must be an object`);
    if (typeof node.id !== 'string' || typeof node.type !== 'string') bad(`${what} needs an id and a type`);
    if (seen.has(node.id as string)) bad(`two parts of the page share the id "${node.id as string}"`);
    seen.add(node.id as string);
  };
  for (const block of blocks) {
    check(block, 'each block');
    if (block.type !== 'section') continue;
    if (!Array.isArray(block.columns)) bad('a section needs its columns');
    for (const column of block.columns as unknown[]) {
      if (!Array.isArray(column)) bad('a section column must be a list');
      for (const widget of column as Node[]) check(widget, 'each widget');
    }
  }

  if (JSON.stringify(blocks).length > PAGE_CONTENT_MAX) bad('the page is too large');
  return blocks as Record<string, unknown>[];
}
