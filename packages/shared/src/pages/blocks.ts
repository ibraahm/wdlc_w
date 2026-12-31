// The page builder's document: what the admin console edits, the API stores
// and the public site renders. A page is a list of full-width blocks; a
// `section` block holds columns of widgets.
//
// Text fields named `html` (and the ones listed as inline HTML below) carry
// rich text; the API cleans every one of them on write. Any text may contain a
// dynamic value such as {{company.tollFree}} (see tokens.ts).

export type ButtonStyle = 'primary' | 'secondary';
export type LinkButton = { label: string; href: string; style?: ButtonStyle; newTab?: boolean };

/** What every block and widget carries. */
type Common = {
  /** Unique within the page. */
  id: string;
  /** Becomes the element's id, so a link can point at it (#anchor). */
  anchor?: string;
  /** Leave the element out on phones, or on wider screens. */
  hideOn?: 'mobile' | 'desktop';
};

// ── Widgets: what sits inside a section's columns ────────────────────────────

/** Pixels of space above a widget that the builder offers; the first widget in a column has none. */
export const SPACE_STEPS = [0, 8, 12, 16, 20, 24, 32, 40, 48, 64] as const;

type WidgetCommon = Common & {
  /** Space above, in pixels. Left unset, the widget takes the usual gap. */
  space?: number;
  /** Hold the widget to a reading width (about 720 px), or a small one (about 450 px), instead of the full column. */
  width?: 'narrow' | 'small';
};

export type HeadingWidget = WidgetCommon & {
  type: 'heading';
  text: string;
  level?: 'h2' | 'h3';
  eyebrow?: string;
  subtitle?: string;
};

export type TextStyle = 'prose' | 'body' | 'compact' | 'large' | 'lead' | 'small';
export type TextWidget = WidgetCommon & { type: 'text'; html: string; style?: TextStyle };

export type CardLink = 'card' | 'plain' | 'text' | 'button' | 'button-secondary';
export type CardItem = {
  title: string;
  /** Inline HTML. */
  html?: string;
  href?: string;
  /**
   * How the link shows: the whole card with "Learn more", the whole card
   * without it, a text link under the words, or a button.
   */
  link?: CardLink;
  linkLabel?: string;
  /** A notice box under the words. Inline HTML. */
  note?: string;
  anchor?: string;
};
export type CardsWidget = WidgetCommon & {
  type: 'cards';
  columns?: 1 | 2 | 3 | 4;
  /**
   * Between a phone and a desktop, cards usually sit two across. 'one' keeps
   * them one per row until the screen is wide; 'full' sets them all across
   * from a tablet up.
   */
  tablet?: 'one' | 'full';
  /** 'h2' where no heading comes between the cards and the page title. */
  level?: 'h2' | 'h3';
  items: CardItem[];
};

export type CalloutVariant = 'gold' | 'info' | 'warning';
export type CalloutWidget = WidgetCommon & { type: 'callout'; variant?: CalloutVariant; html: string };

/** `items` are inline HTML. */
export type ChecklistWidget = WidgetCommon & { type: 'checklist'; items: string[] };

export type StepsWidget = WidgetCommon & {
  type: 'steps';
  /** Three across on wide screens. */
  columns?: boolean;
  items: { title: string; body?: string }[];
};

/** `a` is HTML. */
export type AccordionWidget = WidgetCommon & { type: 'accordion'; items: { q: string; a: string }[] };

/** `value` is inline HTML. `pairs` sets each label above its value, two across, instead of in a ruled table. */
export type FactsWidget = WidgetCommon & { type: 'facts'; layout?: 'pairs'; rows: { label: string; value: string }[] };

/** One or two sentences set large, each under a small label; two sit side by side. */
export type QuoteWidget = WidgetCommon & { type: 'quote'; items: { text: string; label?: string }[] };

/** A boxed panel: a small label, a heading, words, a checklist and a button, each optional. `html` and `items` are HTML. */
export type PanelWidget = WidgetCommon & {
  type: 'panel';
  label?: string;
  title?: string;
  level?: 'h2' | 'h3';
  html?: string;
  items?: string[];
  button?: LinkButton;
};

export type ButtonsWidget = WidgetCommon & { type: 'buttons'; items: LinkButton[] };

export type ImageWidget = WidgetCommon & {
  type: 'image';
  src: string;
  alt: string;
  caption?: string;
  href?: string;
};

export type DividerWidget = WidgetCommon & { type: 'divider' };

/** A part of the site built in code (a form, a map): placed and moved here, edited by a developer. */
export type ModuleWidget = WidgetCommon & { type: 'module'; module: string };

export type Widget =
  | HeadingWidget
  | TextWidget
  | CardsWidget
  | CalloutWidget
  | ChecklistWidget
  | StepsWidget
  | AccordionWidget
  | FactsWidget
  | QuoteWidget
  | PanelWidget
  | ButtonsWidget
  | ImageWidget
  | DividerWidget
  | ModuleWidget;

export type WidgetType = Widget['type'];

// ── Blocks: the full-width bands a page is made of ───────────────────────────

export type HeroBlock = Common & {
  type: 'hero';
  eyebrow?: string;
  title: string;
  subtitle?: string;
  buttons?: LinkButton[];
};

/**
 * one … four: equal columns. aside: a wide column and a narrow one beside it.
 * split: the section heading on the left, the content on the right.
 */
export type SectionLayout = 'one' | 'two' | 'three' | 'four' | 'aside' | 'split';

export type SectionBlock = Common & {
  type: 'section';
  background?: 'plain' | 'muted';
  /** The section's own heading, above its columns. */
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  layout?: SectionLayout;
  /** Space between columns. */
  gap?: 'normal' | 'wide';
  columns: Widget[][];
};

export type CtaBlock = Common & { type: 'cta'; heading: string; subtext?: string; buttons?: LinkButton[] };

export type StatsBlock = Common & { type: 'stats'; items: { value: string; label: string }[] };

export type ModuleBlock = Common & { type: 'module'; module: string };

export type Block = HeroBlock | SectionBlock | CtaBlock | StatsBlock | ModuleBlock;
export type BlockType = Block['type'];

export type PageDocument = Block[];

/** How many columns a section layout has. */
export const LAYOUT_COLUMNS: Record<SectionLayout, number> = { one: 1, two: 2, three: 3, four: 4, aside: 2, split: 1 };

// ── Reading a stored document ────────────────────────────────────────────────

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * A stored document as blocks. Anything that is not a list of objects with an
 * id and a type reads as an empty page; a section always has at least the
 * columns its layout needs.
 */
export function readDocument(value: unknown): PageDocument {
  let parsed = value;
  if (typeof value === 'string') {
    try { parsed = JSON.parse(value); } catch { return []; }
  }
  if (!Array.isArray(parsed)) return [];
  const blocks: Block[] = [];
  for (const raw of parsed) {
    if (!isRecord(raw) || typeof raw.id !== 'string' || typeof raw.type !== 'string') continue;
    if (raw.type === 'section') {
      const layout = (typeof raw.layout === 'string' && raw.layout in LAYOUT_COLUMNS ? raw.layout : 'one') as SectionLayout;
      const stored = Array.isArray(raw.columns) ? raw.columns : [];
      const columns: Widget[][] = [];
      for (let i = 0; i < Math.max(LAYOUT_COLUMNS[layout], 1); i++) {
        const col = Array.isArray(stored[i]) ? stored[i] : [];
        columns.push(col.filter((w: unknown) => isRecord(w) && typeof w.id === 'string' && typeof w.type === 'string') as Widget[]);
      }
      blocks.push({ ...(raw as unknown as SectionBlock), layout, columns });
    } else {
      blocks.push(raw as unknown as Block);
    }
  }
  return blocks;
}

/** Every id in a document, blocks and widgets alike. */
export function documentIds(doc: PageDocument): string[] {
  return doc.flatMap((b) => [b.id, ...(b.type === 'section' ? b.columns.flat().map((w) => w.id) : [])]);
}

/** Module keys a document places, in order. */
export function documentModules(doc: PageDocument): string[] {
  return doc.flatMap((b) =>
    b.type === 'module' ? [b.module] : b.type === 'section' ? b.columns.flat().flatMap((w) => (w.type === 'module' ? [w.module] : [])) : [],
  );
}
