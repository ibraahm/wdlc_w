// What the page builder can put on a page: each block and widget with its
// name, the starting content it is added with, and the fields its editing
// panel shows. The public site draws them in apps/web/src/components/blocks.

import {
  SPACE_STEPS, type Block, type BlockType, type SectionLayout, type Widget, type WidgetType,
} from '@wdlc/shared/pages/blocks';
import { pageModule } from '@wdlc/shared/pages/modules';
import { newId } from './document';

// ── Fields ───────────────────────────────────────────────────────────────────

export type Option = readonly [value: string, label: string];

export type FieldDef =
  | { kind: 'text' | 'textarea' | 'url'; name: string; label: string; help?: string; placeholder?: string }
  /** rich: paragraphs, headings and lists. inline: one run of text with bold, italic and links. */
  | { kind: 'rich' | 'inline'; name: string; label: string; help?: string }
  | { kind: 'select'; name: string; label: string; options: readonly Option[]; help?: string }
  | { kind: 'toggle'; name: string; label: string; help?: string }
  /** One nested object with fields of its own (a panel's button). */
  | { kind: 'group'; name: string; label: string; fields: readonly FieldDef[] }
  /** A repeating group. `titleOf` names an item in its closed row; `strings` holds plain strings (inline text) instead of objects. */
  | { kind: 'list'; name: string; label: string; item: string; fields: readonly FieldDef[]; titleOf: string; create: () => unknown; strings?: true; max?: number };

const BUTTON_FIELDS: FieldDef[] = [
  { kind: 'text', name: 'label', label: 'Label' },
  { kind: 'url', name: 'href', label: 'Link' },
  { kind: 'select', name: 'style', label: 'Look', options: [['', 'Solid'], ['secondary', 'Outlined']] },
  { kind: 'toggle', name: 'newTab', label: 'Open in a new tab' },
];

const buttons = (name: 'buttons' | 'items', max = 3): FieldDef => ({
  kind: 'list', name, label: 'Buttons', item: 'button', titleOf: 'label', max,
  fields: BUTTON_FIELDS,
  create: () => ({ label: 'Button', href: '' }),
});

/** On every block and widget, under "Layout & visibility". */
const VISIBILITY: FieldDef[] = [
  { kind: 'select', name: 'hideOn', label: 'Show on', options: [['', 'All screens'], ['mobile', 'Wider screens only'], ['desktop', 'Phones only']] },
  { kind: 'text', name: 'anchor', label: 'Anchor', placeholder: 'e.g. our-rights', help: 'Lets a link jump here: add #our-rights to the page’s address.' },
];

export const BLOCK_ADVANCED: FieldDef[] = VISIBILITY;

export const WIDGET_ADVANCED: FieldDef[] = [
  { kind: 'select', name: 'space', label: 'Space above', options: [['', 'Usual'], ...SPACE_STEPS.map((px) => [String(px), px === 0 ? 'None' : `${px} px`] as const)] },
  { kind: 'select', name: 'width', label: 'Width', options: [['', 'The full column'], ['narrow', 'Reading width (about 720 px)'], ['small', 'Small (about 450 px)']] },
  ...VISIBILITY,
];

/** Fields stored as numbers though a select hands back text. */
export const NUMBER_FIELDS = new Set(['space', 'columns']);

// ── Catalog ──────────────────────────────────────────────────────────────────

export type CatalogEntry<T> = {
  label: string;
  hint: string;
  /** SVG path data on a 24px grid. */
  icon: string;
  create: () => T;
  fields: FieldDef[];
};

const SECTION_HEADING: FieldDef[] = [
  { kind: 'text', name: 'title', label: 'Section heading', help: 'Optional. Shown above the section’s content.' },
  { kind: 'text', name: 'eyebrow', label: 'Small label above the heading' },
  { kind: 'textarea', name: 'subtitle', label: 'Line under the heading' },
];

export const LAYOUT_OPTIONS: readonly (readonly [SectionLayout, string])[] = [
  ['one', 'One column'],
  ['two', 'Two columns'],
  ['three', 'Three columns'],
  ['four', 'Four columns'],
  ['aside', 'Wide column with a side column'],
  ['split', 'Heading on the left, content on the right'],
];

export const BLOCKS: Record<BlockType, CatalogEntry<Block>> = {
  hero: {
    label: 'Page title',
    hint: 'The band at the top of a page: its title, with an optional line and buttons.',
    icon: 'M3 5h18v14H3zM7 10h10M7 14h6',
    create: () => ({ id: newId(), type: 'hero', title: 'Page title', subtitle: 'A sentence that says what this page is for.' }),
    fields: [
      { kind: 'text', name: 'title', label: 'Title' },
      { kind: 'text', name: 'eyebrow', label: 'Small label above the title' },
      { kind: 'textarea', name: 'subtitle', label: 'Line under the title' },
      buttons('buttons'),
    ],
  },
  section: {
    label: 'Section',
    hint: 'A band of the page that holds content in one or more columns.',
    icon: 'M3 5h18v14H3zM12 5v14',
    create: () => ({ id: newId(), type: 'section', layout: 'one', columns: [[]] }),
    fields: [
      ...SECTION_HEADING,
      { kind: 'select', name: 'layout', label: 'Columns', options: LAYOUT_OPTIONS },
      { kind: 'select', name: 'background', label: 'Background', options: [['', 'Plain'], ['muted', 'Tinted']] },
      { kind: 'select', name: 'gap', label: 'Space between columns', options: [['', 'Wide'], ['normal', 'Close']] },
    ],
  },
  cta: {
    label: 'Call to action',
    hint: 'A navy band with a heading and buttons, usually last on the page.',
    icon: 'M3 8h18v8H3zM14 12h4',
    create: () => ({ id: newId(), type: 'cta', heading: 'Ready to send money?', buttons: [{ label: 'Find an Agent', href: '/us/find-an-agent' }] }),
    fields: [
      { kind: 'text', name: 'heading', label: 'Heading' },
      { kind: 'textarea', name: 'subtext', label: 'Line under the heading' },
      buttons('buttons'),
    ],
  },
  stats: {
    label: 'Figures',
    hint: 'A strip of up to four numbers with a label each.',
    icon: 'M3 9h18v6H3zM9 9v6M15 9v6',
    create: () => ({ id: newId(), type: 'stats', items: [{ value: '{{company.foundedYear}}', label: 'Founded' }, { value: '{{licenses.count}}', label: 'Licensed jurisdictions' }, { value: '{{company.nmls}}', label: 'NMLS ID' }] }),
    fields: [{
      kind: 'list', name: 'items', label: 'Figures', item: 'figure', titleOf: 'label', max: 4,
      fields: [{ kind: 'text', name: 'value', label: 'Figure' }, { kind: 'text', name: 'label', label: 'Label' }],
      create: () => ({ value: '0', label: 'Label' }),
    }],
  },
  module: {
    label: 'Built-in part',
    hint: 'A part of the site that is built in code.',
    icon: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
    create: () => ({ id: newId(), type: 'module', module: '' }),
    fields: [],
  },
};

const LINK_LOOKS: readonly Option[] = [
  ['', 'The whole card, with “Learn more”'],
  ['plain', 'The whole card, nothing added'],
  ['text', 'A text link under the words'],
  ['button', 'A solid button'],
  ['button-secondary', 'An outlined button'],
];

export const WIDGETS: Record<WidgetType, CatalogEntry<Widget>> = {
  heading: {
    label: 'Heading',
    hint: 'A heading, with an optional small label and a line under it.',
    icon: 'M6 5v14M18 5v14M6 12h12',
    create: () => ({ id: newId(), type: 'heading', text: 'A heading' }),
    fields: [
      { kind: 'text', name: 'text', label: 'Heading' },
      { kind: 'select', name: 'level', label: 'Size', options: [['', 'Section heading'], ['h3', 'Smaller heading']] },
      { kind: 'text', name: 'eyebrow', label: 'Small label above' },
      { kind: 'textarea', name: 'subtitle', label: 'Line under the heading' },
    ],
  },
  text: {
    label: 'Text',
    hint: 'Paragraphs, with headings, lists and links.',
    icon: 'M4 6h16M4 10h16M4 14h16M4 18h10',
    create: () => ({ id: newId(), type: 'text', style: 'body', html: '<p>Write here.</p>' }),
    fields: [
      { kind: 'rich', name: 'html', label: 'Text' },
      {
        kind: 'select', name: 'style', label: 'Look',
        options: [['body', 'Body text'], ['compact', 'Slightly smaller body text'], ['large', 'Larger body text'], ['lead', 'Opening paragraph'], ['prose', 'Long document (policies)'], ['small', 'Fine print']],
      },
    ],
  },
  buttons: {
    label: 'Buttons',
    hint: 'One to three buttons in a row.',
    icon: 'M3 9h8v6H3zM13 9h8v6h-8z',
    create: () => ({ id: newId(), type: 'buttons', items: [{ label: 'Find an Agent', href: '/us/find-an-agent' }] }),
    fields: [buttons('items')],
  },
  image: {
    label: 'Image',
    hint: 'A picture from a web address.',
    icon: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6',
    create: () => ({ id: newId(), type: 'image', src: '', alt: '' }),
    fields: [
      { kind: 'url', name: 'src', label: 'Image address', placeholder: 'https://…', help: 'The picture must already be online: paste its https:// address.' },
      { kind: 'text', name: 'alt', label: 'Description', help: 'Read aloud to people who cannot see the picture. Leave empty only for decoration.' },
      { kind: 'text', name: 'caption', label: 'Caption' },
      { kind: 'url', name: 'href', label: 'Link when clicked' },
    ],
  },
  cards: {
    label: 'Cards',
    hint: 'Boxes side by side, each with a title, a few words and an optional link.',
    icon: 'M3 5h8v14H3zM13 5h8v14h-8z',
    create: () => ({
      id: newId(), type: 'cards', columns: 3,
      items: [{ title: 'First card', html: 'A sentence or two.' }, { title: 'Second card', html: 'A sentence or two.' }, { title: 'Third card', html: 'A sentence or two.' }],
    }),
    fields: [
      { kind: 'select', name: 'columns', label: 'Cards per row', options: [['1', 'One'], ['2', 'Two'], ['3', 'Three'], ['4', 'Four']] },
      {
        kind: 'list', name: 'items', label: 'Cards', item: 'card', titleOf: 'title', max: 12,
        fields: [
          { kind: 'text', name: 'title', label: 'Title' },
          { kind: 'inline', name: 'html', label: 'Words' },
          { kind: 'url', name: 'href', label: 'Link' },
          { kind: 'select', name: 'link', label: 'How the link shows', options: LINK_LOOKS },
          { kind: 'text', name: 'linkLabel', label: 'Link wording', placeholder: 'Learn more' },
          { kind: 'inline', name: 'note', label: 'Notice box under the words' },
          { kind: 'text', name: 'anchor', label: 'Anchor' },
        ],
        create: () => ({ title: 'New card', html: 'A sentence or two.' }),
      },
      { kind: 'select', name: 'tablet', label: 'On tablets', options: [['', 'Two across'], ['one', 'One per row'], ['full', 'All across, as on a desktop']] },
      { kind: 'select', name: 'level', label: 'Card titles are', options: [['', 'Small headings'], ['h2', 'Section headings (no heading above the cards)']] },
    ],
  },
  callout: {
    label: 'Notice box',
    hint: 'A highlighted box for something readers must not miss.',
    icon: 'M4 5h16v14H4zM4 5v14M9 10h7M9 14h5',
    create: () => ({ id: newId(), type: 'callout', variant: 'gold', html: 'Something readers should not miss.' }),
    fields: [
      { kind: 'inline', name: 'html', label: 'Words' },
      { kind: 'select', name: 'variant', label: 'Kind', options: [['gold', 'Highlight (gold)'], ['info', 'Information (navy)'], ['warning', 'Warning (red)']] },
    ],
  },
  checklist: {
    label: 'Checklist',
    hint: 'A list with a tick beside each line.',
    icon: 'M4 7l2 2 3-3M12 7h8M4 13l2 2 3-3M12 13h8M4 19l2 2 3-3M12 19h8',
    create: () => ({ id: newId(), type: 'checklist', items: ['First point', 'Second point', 'Third point'] }),
    fields: [{ kind: 'list', name: 'items', label: 'Lines', item: 'line', titleOf: '', strings: true, max: 30, fields: [{ kind: 'inline', name: '', label: 'Line' }], create: () => 'New point' }],
  },
  steps: {
    label: 'Steps',
    hint: 'Numbered steps, down the page or three across.',
    icon: 'M4 6h2v2H4zM9 7h11M4 11h2v2H4zM9 12h11M4 16h2v2H4zM9 17h11',
    create: () => ({ id: newId(), type: 'steps', items: [{ title: 'First step', body: 'What happens.' }, { title: 'Second step', body: 'What happens next.' }, { title: 'Third step', body: 'How it ends.' }] }),
    fields: [
      { kind: 'toggle', name: 'columns', label: 'Three across on wide screens' },
      {
        kind: 'list', name: 'items', label: 'Steps', item: 'step', titleOf: 'title', max: 9,
        fields: [{ kind: 'text', name: 'title', label: 'Step' }, { kind: 'inline', name: 'body', label: 'Detail' }],
        create: () => ({ title: 'New step', body: '' }),
      },
    ],
  },
  accordion: {
    label: 'Questions',
    hint: 'Questions that open to show their answers.',
    icon: 'M4 6h16M4 12h16M4 18h16M18 4v4M16 6h4',
    create: () => ({ id: newId(), type: 'accordion', items: [{ q: 'A question customers ask?', a: 'The answer.' }, { q: 'Another question?', a: 'Its answer.' }] }),
    fields: [{
      kind: 'list', name: 'items', label: 'Questions', item: 'question', titleOf: 'q', max: 40,
      fields: [{ kind: 'text', name: 'q', label: 'Question' }, { kind: 'rich', name: 'a', label: 'Answer' }],
      create: () => ({ q: 'New question?', a: 'The answer.' }),
    }],
  },
  facts: {
    label: 'Fact table',
    hint: 'Two columns: what, and the fact.',
    icon: 'M4 5h16v14H4zM4 10h16M4 15h16M10 5v14',
    create: () => ({ id: newId(), type: 'facts', rows: [{ label: 'Phone', value: '{{company.tollFree}}' }, { label: 'Email', value: '{{company.email}}' }] }),
    fields: [{
      kind: 'list', name: 'rows', label: 'Rows', item: 'row', titleOf: 'label', max: 40,
      fields: [{ kind: 'text', name: 'label', label: 'Label' }, { kind: 'inline', name: 'value', label: 'Value' }],
      create: () => ({ label: 'Label', value: 'Value' }),
    }, { kind: 'select', name: 'layout', label: 'Look', options: [['', 'A ruled table'], ['pairs', 'Label above each value, two across']] }],
  },
  quote: {
    label: 'Statement',
    hint: 'A sentence set large, with a rule beside it: a mission, a promise. Two sit side by side.',
    icon: 'M6 5v14M10 8h9M10 12h9M10 16h5',
    create: () => ({ id: newId(), type: 'quote', items: [{ label: 'Our promise', text: 'A sentence worth setting apart.' }] }),
    fields: [{
      kind: 'list', name: 'items', label: 'Statements', item: 'statement', titleOf: 'label', max: 4,
      fields: [{ kind: 'textarea', name: 'text', label: 'Statement' }, { kind: 'text', name: 'label', label: 'Small label above' }],
      create: () => ({ label: 'Label', text: 'A sentence worth setting apart.' }),
    }],
  },
  panel: {
    label: 'Panel',
    hint: 'A box that stands apart: a small label, a heading, a few words, a checklist and a button. Use what you need.',
    icon: 'M4 5h16v14H4zM8 9h8M8 13h8M8 17h4',
    create: () => ({ id: newId(), type: 'panel', title: 'A heading', html: '<p>A few words that deserve a box of their own.</p>', button: { label: 'Contact us', href: '/us/support/contact' } }),
    fields: [
      { kind: 'text', name: 'label', label: 'Small label' },
      { kind: 'text', name: 'title', label: 'Heading' },
      { kind: 'rich', name: 'html', label: 'Words' },
      { kind: 'list', name: 'items', label: 'Checklist', item: 'line', titleOf: '', strings: true, max: 12, fields: [{ kind: 'inline', name: '', label: 'Line' }], create: () => 'New point' },
      { kind: 'group', name: 'button', label: 'Button', fields: BUTTON_FIELDS },
      { kind: 'select', name: 'level', label: 'The heading is', options: [['', 'A small heading'], ['h2', 'A section heading (nothing above the panel)']] },
    ],
  },
  divider: {
    label: 'Divider',
    hint: 'A thin line between two things.',
    icon: 'M3 12h18',
    create: () => ({ id: newId(), type: 'divider' }),
    fields: [],
  },
  module: {
    label: 'Built-in part',
    hint: 'A part of the site that is built in code.',
    icon: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
    create: () => ({ id: newId(), type: 'module', module: '' }),
    fields: [],
  },
};

/** The palette, in the order the builder lists it. Modules are added from their own list. */
export const PALETTE_BLOCKS: BlockType[] = ['hero', 'section', 'cta', 'stats'];
export const PALETTE_WIDGETS: WidgetType[] = ['heading', 'text', 'buttons', 'image', 'cards', 'panel', 'callout', 'checklist', 'steps', 'accordion', 'facts', 'quote', 'divider'];

/** A section starter per layout, for the palette. */
export const SECTION_STARTERS: readonly (readonly [SectionLayout, string, string])[] = [
  ['one', 'One column', 'M4 5h16v14H4z'],
  ['two', 'Two columns', 'M4 5h7v14H4zM13 5h7v14h-7z'],
  ['three', 'Three columns', 'M3 5h5v14H3zM9.5 5h5v14h-5zM16 5h5v14h-5z'],
  ['aside', 'Wide + side', 'M3 5h11v14H3zM16 5h5v14h-5z'],
  ['split', 'Heading left', 'M3 6h6M3 10h4M12 5h9v14h-9z'],
];

const isBlockType = (type: string): type is BlockType => type in BLOCKS;

/** The catalog entry for a node; a type this console does not know has none. */
export function entryFor(node: { type: string }, top: boolean): CatalogEntry<Block> | CatalogEntry<Widget> | undefined {
  return top ? (isBlockType(node.type) ? BLOCKS[node.type] : undefined) : WIDGETS[node.type as WidgetType];
}

/** What to call a node in the layers list: its kind, and its own words when it has some. */
export function nodeLabel(node: Block | Widget, top: boolean): { kind: string; text: string } {
  const n = node as unknown as Record<string, unknown>;
  if (node.type === 'module') return { kind: 'Built-in', text: pageModule(String(n.module))?.label ?? String(n.module) };
  const kind = entryFor(node, top)?.label ?? node.type;
  const own = [n.title, n.heading, n.text, n.label].find((v) => typeof v === 'string' && v) as string | undefined;
  const html = typeof n.html === 'string' ? n.html.replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim() : '';
  const list = (Array.isArray(n.items) ? n.items : Array.isArray(n.rows) ? n.rows : null) as unknown[] | null;
  return { kind, text: own ?? (html || (list ? `${list.length} ${list.length === 1 ? 'item' : 'items'}` : '')) };
}
