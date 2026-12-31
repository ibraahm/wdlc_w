// Changes to a page builder document. Every function returns a new document
// and leaves its argument alone, so each step can be kept for undo.

import {
  LAYOUT_COLUMNS, type Block, type PageDocument, type SectionBlock, type SectionLayout, type Widget,
} from '@wdlc/shared/pages/blocks';

export type Node = Block | Widget;

/** Where an id sits: a block of the page, or a widget in one column of a section. */
export type Location =
  | { kind: 'block'; index: number; block: Block }
  | { kind: 'widget'; blockIndex: number; section: SectionBlock; column: number; index: number; widget: Widget };

/** A place for a widget: a column of a section, at `index` (the end when absent). */
export type WidgetTarget = { sectionId: string; column: number; index?: number };

export const newId = () => `n${Math.random().toString(36).slice(2, 10)}`;

export function locate(doc: PageDocument, id: string | null): Location | null {
  if (!id) return null;
  for (let index = 0; index < doc.length; index++) {
    const block = doc[index];
    if (block.id === id) return { kind: 'block', index, block };
    if (block.type !== 'section') continue;
    for (let column = 0; column < block.columns.length; column++) {
      const at = block.columns[column].findIndex((w) => w.id === id);
      if (at >= 0) return { kind: 'widget', blockIndex: index, section: block, column, index: at, widget: block.columns[column][at] };
    }
  }
  return null;
}

export const nodeOf = (doc: PageDocument, id: string | null): Node | null => {
  const at = locate(doc, id);
  return at ? (at.kind === 'block' ? at.block : at.widget) : null;
};

const withColumns = (doc: PageDocument, blockIndex: number, columns: Widget[][]): PageDocument =>
  doc.map((b, i) => (i === blockIndex ? ({ ...(b as SectionBlock), columns }) : b));

const withColumn = (doc: PageDocument, at: { blockIndex: number; section: SectionBlock; column: number }, widgets: Widget[]): PageDocument =>
  withColumns(doc, at.blockIndex, at.section.columns.map((c, i) => (i === at.column ? widgets : c)));

/** Replaces the node's fields with `patch`; a field patched to undefined or '' is removed. */
export function patchNode(doc: PageDocument, id: string, patch: Record<string, unknown>): PageDocument {
  const at = locate(doc, id);
  if (!at) return doc;
  const merge = <T extends Node>(node: T): T => {
    const next: Record<string, unknown> = { ...node, ...patch };
    for (const [key, value] of Object.entries(patch)) if (value === undefined || value === '') delete next[key];
    return next as T;
  };
  if (at.kind === 'block') return doc.map((b, i) => (i === at.index ? merge(b) : b));
  return withColumn(doc, at, at.section.columns[at.column].map((w, i) => (i === at.index ? merge(w) : w)));
}

export function removeNode(doc: PageDocument, id: string): PageDocument {
  const at = locate(doc, id);
  if (!at) return doc;
  if (at.kind === 'block') return doc.filter((_, i) => i !== at.index);
  return withColumn(doc, at, at.section.columns[at.column].filter((_, i) => i !== at.index));
}

/** A copy with new ids throughout, so it can sit in the same page as its original. */
export function withNewIds<T extends Node>(node: T): T {
  const copy = structuredClone(node) as T & { columns?: Widget[][] };
  copy.id = newId();
  if (copy.type === 'section' && Array.isArray(copy.columns)) copy.columns = copy.columns.map((col) => col.map((w) => ({ ...w, id: newId() })));
  return copy;
}

/** Puts a copy straight after the original; returns the copy's id with the document. */
export function duplicateNode(doc: PageDocument, id: string): { doc: PageDocument; id: string | null } {
  const at = locate(doc, id);
  if (!at) return { doc, id: null };
  if (at.kind === 'block') {
    const copy = withNewIds(at.block);
    return { doc: [...doc.slice(0, at.index + 1), copy, ...doc.slice(at.index + 1)], id: copy.id };
  }
  const copy = withNewIds(at.widget);
  const widgets = at.section.columns[at.column];
  return { doc: withColumn(doc, at, [...widgets.slice(0, at.index + 1), copy, ...widgets.slice(at.index + 1)]), id: copy.id };
}

/**
 * One step up or down. A block moves among the page's blocks; a widget moves
 * within its column and, at the column's edge, into the next column that way.
 */
export function moveNode(doc: PageDocument, id: string, direction: -1 | 1): PageDocument {
  const at = locate(doc, id);
  if (!at) return doc;
  if (at.kind === 'block') {
    const to = at.index + direction;
    if (to < 0 || to >= doc.length) return doc;
    const next = [...doc];
    [next[at.index], next[to]] = [next[to], next[at.index]];
    return next;
  }
  const widgets = at.section.columns[at.column];
  const to = at.index + direction;
  if (to >= 0 && to < widgets.length) {
    const next = [...widgets];
    [next[at.index], next[to]] = [next[to], next[at.index]];
    return withColumn(doc, at, next);
  }
  const column = at.column + direction;
  if (column < 0 || column >= at.section.columns.length) return doc;
  const columns = at.section.columns.map((c, i) => {
    if (i === at.column) return c.filter((_, j) => j !== at.index);
    if (i === column) return direction === 1 ? [at.widget, ...c] : [...c, at.widget];
    return c;
  });
  return withColumns(doc, at.blockIndex, columns);
}

/** Inserts a block after the block that holds `afterId` (the block itself, or its section); at the end without one. */
export function insertBlock(doc: PageDocument, block: Block, afterId: string | null): PageDocument {
  const at = locate(doc, afterId);
  const index = at ? (at.kind === 'block' ? at.index : at.blockIndex) + 1 : doc.length;
  return [...doc.slice(0, index), block, ...doc.slice(index)];
}

export function insertWidget(doc: PageDocument, widget: Widget, target: WidgetTarget): PageDocument {
  const at = locate(doc, target.sectionId);
  if (!at || at.kind !== 'block' || at.block.type !== 'section') return doc;
  const section = at.block;
  const column = Math.min(Math.max(target.column, 0), section.columns.length - 1);
  const widgets = section.columns[column];
  const index = target.index === undefined ? widgets.length : Math.min(Math.max(target.index, 0), widgets.length);
  return withColumn(doc, { blockIndex: at.index, section, column }, [...widgets.slice(0, index), widget, ...widgets.slice(index)]);
}

/**
 * Where a new widget goes given what is selected: after a selected widget, at
 * the end of a selected section's first column, or nowhere (null) when the
 * selection holds no widgets, in which case the caller starts a new section.
 */
export function widgetTargetFor(doc: PageDocument, selectedId: string | null): WidgetTarget | null {
  const at = locate(doc, selectedId);
  if (!at) return null;
  if (at.kind === 'widget') return { sectionId: at.section.id, column: at.column, index: at.index + 1 };
  return at.block.type === 'section' ? { sectionId: at.block.id, column: 0 } : null;
}

/** Moves a block to sit before the block at `index` (as counted before the move). */
export function moveBlockTo(doc: PageDocument, id: string, index: number): PageDocument {
  const at = locate(doc, id);
  if (!at || at.kind !== 'block') return doc;
  const without = doc.filter((_, i) => i !== at.index);
  const to = Math.min(Math.max(index > at.index ? index - 1 : index, 0), without.length);
  return [...without.slice(0, to), at.block, ...without.slice(to)];
}

/** Moves a widget to `target`, which may be in another column or another section. */
export function moveWidgetTo(doc: PageDocument, id: string, target: WidgetTarget): PageDocument {
  const at = locate(doc, id);
  if (!at || at.kind !== 'widget') return doc;
  const sameColumn = at.section.id === target.sectionId && at.column === target.column;
  const index = target.index === undefined ? undefined : sameColumn && target.index > at.index ? target.index - 1 : target.index;
  return insertWidget(removeNode(doc, id), at.widget, { ...target, index });
}

/**
 * Changes a section's layout. Columns the new layout lacks give their widgets
 * to its last column, so nothing is lost; columns it adds start empty.
 */
export function setLayout(doc: PageDocument, sectionId: string, layout: SectionLayout): PageDocument {
  const at = locate(doc, sectionId);
  if (!at || at.kind !== 'block' || at.block.type !== 'section') return doc;
  const count = LAYOUT_COLUMNS[layout];
  const old = at.block.columns;
  const columns = Array.from({ length: count }, (_, i) => (i < count - 1 ? old[i] ?? [] : old.slice(i).flat()));
  return doc.map((b, i) => (i === at.index ? { ...(b as SectionBlock), layout, columns } : b));
}

/** A document with fresh ids on every block and widget (a template, a duplicated page). */
export const withFreshIds = (doc: PageDocument): PageDocument => doc.map((b) => withNewIds(b));

/** Whether two documents hold the same content, ids included. */
export const sameDocument = (a: PageDocument, b: PageDocument) => JSON.stringify(a) === JSON.stringify(b);
