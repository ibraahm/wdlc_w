// Tidies what a browser's editing produces (and what people paste from Word
// or a web page) down to the markup the site styles: paragraphs, headings,
// lists, bold, italic and links. The API applies its own, stricter cleaning
// when a page is saved; this keeps the editor's output readable and the
// canvas preview honest in the meantime.

const KEEP: Record<string, string> = {
  P: 'p', H2: 'h2', H3: 'h3', H4: 'h4', UL: 'ul', OL: 'ol', LI: 'li', BLOCKQUOTE: 'blockquote', BR: 'br', HR: 'hr',
  STRONG: 'strong', B: 'strong', EM: 'em', I: 'em', U: 'u', A: 'a', SMALL: 'small', SUP: 'sup', SUB: 'sub',
  // Common in pasted text: a heading too big for page content, and a div used as a paragraph.
  H1: 'h2', H5: 'h4', H6: 'h4', DIV: 'p',
};
const INLINE = new Set(['strong', 'em', 'u', 'a', 'small', 'sup', 'sub', 'br']);
const DROP = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'META', 'LINK', 'TITLE', 'HEAD', 'NOSCRIPT', 'TEMPLATE', 'SVG']);
const SAFE_HREF = /^(\/(?!\/)|#|https?:\/\/|mailto:|tel:|\{\{)/i;

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attr = (text: string) => escape(text).replace(/"/g, '&quot;');

function walk(node: Node, inline: boolean): string {
  if (node.nodeType === Node.TEXT_NODE) return escape(node.textContent ?? '');
  if (node.nodeType !== Node.ELEMENT_NODE) return '';
  const el = node as HTMLElement;
  if (DROP.has(el.tagName.toUpperCase())) return '';
  const inner = Array.from(el.childNodes, (child) => walk(child, inline)).join('');
  const tag = KEEP[el.tagName];
  if (!tag) return inner;
  if (tag === 'br' || tag === 'hr') return inline && tag === 'hr' ? '' : `<${tag}>`;
  if (inline && !INLINE.has(tag)) return inner ? `${inner}<br>` : '';
  if (tag === 'a') {
    const href = (el.getAttribute('href') ?? '').trim();
    return SAFE_HREF.test(href) ? `<a href="${attr(href)}">${inner}</a>` : inner;
  }
  // An empty block is the editor's placeholder for a blank line.
  if (!inner.replace(/<br>/g, '').trim() && tag !== 'li') return '';
  return `<${tag}>${inner}</${tag}>`;
}

/**
 * `inline`: one run of text (bold, italic, links, line breaks) with no
 * paragraphs. Otherwise blocks, with any loose text wrapped in a paragraph.
 */
export function cleanHtml(html: string, inline: boolean): string {
  const body = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html').body;
  if (inline) return walk(body, true).replace(/(<br>)+$/, '').trim();

  let out = '';
  let loose = '';
  const flush = () => {
    if (loose.replace(/<br>/g, '').trim()) out += `<p>${loose.trim()}</p>`;
    loose = '';
  };
  for (const child of Array.from(body.childNodes)) {
    const piece = walk(child, false);
    const tag = child.nodeType === Node.ELEMENT_NODE ? KEEP[(child as HTMLElement).tagName] : undefined;
    if (tag && !INLINE.has(tag)) {
      flush();
      out += piece;
    } else {
      loose += piece;
    }
  }
  flush();
  return out;
}

/** The words of some HTML, for a label. */
export const plainText = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
