// Helpers for writing a default document by hand: blocks and widgets are
// written without ids, and `page` numbers them by position, so the ids are
// stable from one build to the next.

import type { Block, PageDocument, SectionBlock, Widget } from '../blocks';

type Unnumbered<T> = T extends unknown ? Omit<T, 'id'> : never;
export type WidgetDraft = Unnumbered<Widget>;
export type SectionDraft = Omit<SectionBlock, 'id' | 'columns' | 'type'> & { type: 'section'; columns: WidgetDraft[][] };
export type BlockDraft = Unnumbered<Exclude<Block, SectionBlock>> | SectionDraft;

/** Ids are b1, b2, … for blocks and b2c1w1 for the first widget in a section's first column. */
export function page(blocks: BlockDraft[]): PageDocument {
  return blocks.map((block, i): Block => {
    const id = `b${i + 1}`;
    if (block.type !== 'section') return { ...block, id } as Block;
    return {
      ...block,
      id,
      columns: block.columns.map((widgets, c) => widgets.map((widget, w) => ({ ...widget, id: `${id}c${c + 1}w${w + 1}` }) as Widget)),
    };
  });
}

/** A one-column section. */
export const section = (widgets: WidgetDraft[], options: Omit<SectionDraft, 'type' | 'columns'> = {}): SectionDraft =>
  ({ type: 'section', layout: 'one', ...options, columns: [widgets] });

/** A section with several columns; give `layout` to match their number. */
export const columns = (cols: WidgetDraft[][], options: Omit<SectionDraft, 'type' | 'columns'> & { layout: NonNullable<SectionDraft['layout']> }): SectionDraft =>
  ({ type: 'section', ...options, columns: cols });
