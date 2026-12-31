import { describe, expect, it } from 'vitest';
import type { PageDocument, SectionBlock, Widget } from '@wdlc/shared/pages/blocks';
import { documentIds } from '@wdlc/shared/pages/blocks';
import {
  duplicateNode, insertBlock, insertWidget, locate, moveBlockTo, moveNode, moveWidgetTo, patchNode, removeNode, setLayout,
  widgetTargetFor, withFreshIds,
} from './document';

const text = (id: string): Widget => ({ id, type: 'text', html: `<p>${id}</p>` });
const doc = (): PageDocument => [
  { id: 'hero', type: 'hero', title: 'Title' },
  { id: 's1', type: 'section', layout: 'two', columns: [[text('a'), text('b')], [text('c')]] },
  { id: 'cta', type: 'cta', heading: 'Go' },
];
const order = (d: PageDocument) => d.map((b) => b.id);
const columns = (d: PageDocument, id = 's1') => (d.find((b) => b.id === id) as SectionBlock).columns.map((c) => c.map((w) => w.id));

describe('locate', () => {
  it('finds a block, a widget, and nothing', () => {
    expect(locate(doc(), 'cta')).toMatchObject({ kind: 'block', index: 2 });
    expect(locate(doc(), 'c')).toMatchObject({ kind: 'widget', blockIndex: 1, column: 1, index: 0 });
    expect(locate(doc(), 'nope')).toBeNull();
    expect(locate(doc(), null)).toBeNull();
  });
});

describe('patchNode', () => {
  it('changes one node and leaves the original document alone', () => {
    const before = doc();
    const after = patchNode(before, 'a', { html: '<p>new</p>', width: 'narrow' });
    expect(locate(after, 'a')).toMatchObject({ widget: { html: '<p>new</p>', width: 'narrow' } });
    expect(before).toEqual(doc());
  });

  it('removes a field patched to nothing', () => {
    const after = patchNode(patchNode(doc(), 'hero', { subtitle: 'Sub' }), 'hero', { subtitle: '' });
    expect(after[0]).toEqual({ id: 'hero', type: 'hero', title: 'Title' });
  });
});

describe('removeNode and duplicateNode', () => {
  it('removes a block or a widget', () => {
    expect(order(removeNode(doc(), 'hero'))).toEqual(['s1', 'cta']);
    expect(columns(removeNode(doc(), 'b'))).toEqual([['a'], ['c']]);
  });

  it('copies a node next to its original, with ids of its own all the way down', () => {
    const { doc: withCopy, id } = duplicateNode(doc(), 's1');
    expect(order(withCopy)).toEqual(['hero', 's1', id, 'cta']);
    const ids = documentIds(withCopy);
    expect(new Set(ids).size).toBe(ids.length);
    expect(columns(withCopy, id!).map((c) => c.length)).toEqual([2, 1]);

    const widgetCopy = duplicateNode(doc(), 'a');
    expect(columns(widgetCopy.doc)[0]).toEqual(['a', widgetCopy.id, 'b']);
  });
});

describe('moveNode', () => {
  it('moves a block one place and stops at the ends', () => {
    expect(order(moveNode(doc(), 'cta', -1))).toEqual(['hero', 'cta', 's1']);
    expect(order(moveNode(doc(), 'hero', -1))).toEqual(['hero', 's1', 'cta']);
    expect(order(moveNode(doc(), 'cta', 1))).toEqual(['hero', 's1', 'cta']);
  });

  it('moves a widget within its column, then on into the next column', () => {
    expect(columns(moveNode(doc(), 'a', 1))).toEqual([['b', 'a'], ['c']]);
    expect(columns(moveNode(doc(), 'b', 1))).toEqual([['a'], ['b', 'c']]);
    expect(columns(moveNode(doc(), 'c', -1))).toEqual([['a', 'b', 'c'], []]);
    expect(columns(moveNode(doc(), 'c', 1))).toEqual([['a', 'b'], ['c']]);
  });
});

describe('inserting', () => {
  it('adds a block after the selected block, after the section of a selected widget, or at the end', () => {
    const block = { id: 'new', type: 'stats' as const, items: [] };
    expect(order(insertBlock(doc(), block, 'hero'))).toEqual(['hero', 'new', 's1', 'cta']);
    expect(order(insertBlock(doc(), block, 'b'))).toEqual(['hero', 's1', 'new', 'cta']);
    expect(order(insertBlock(doc(), block, null))).toEqual(['hero', 's1', 'cta', 'new']);
  });

  it('adds a widget where asked, keeping to the columns the section has', () => {
    expect(columns(insertWidget(doc(), text('n'), { sectionId: 's1', column: 0, index: 1 }))).toEqual([['a', 'n', 'b'], ['c']]);
    expect(columns(insertWidget(doc(), text('n'), { sectionId: 's1', column: 9 }))).toEqual([['a', 'b'], ['c', 'n']]);
    expect(insertWidget(doc(), text('n'), { sectionId: 'hero', column: 0 })).toEqual(doc());
  });

  it('picks the place for a new widget from the selection', () => {
    expect(widgetTargetFor(doc(), 'a')).toEqual({ sectionId: 's1', column: 0, index: 1 });
    expect(widgetTargetFor(doc(), 's1')).toEqual({ sectionId: 's1', column: 0 });
    expect(widgetTargetFor(doc(), 'hero')).toBeNull();
    expect(widgetTargetFor(doc(), null)).toBeNull();
  });
});

describe('dragging', () => {
  it('drops a block before another, whichever way it travels', () => {
    expect(order(moveBlockTo(doc(), 'cta', 0))).toEqual(['cta', 'hero', 's1']);
    expect(order(moveBlockTo(doc(), 'hero', 3))).toEqual(['s1', 'cta', 'hero']);
    expect(order(moveBlockTo(doc(), 'hero', 2))).toEqual(['s1', 'hero', 'cta']);
    expect(order(moveBlockTo(doc(), 's1', 1))).toEqual(['hero', 's1', 'cta']);
  });

  it('drops a widget into another column, or lower in its own', () => {
    expect(columns(moveWidgetTo(doc(), 'a', { sectionId: 's1', column: 1, index: 1 }))).toEqual([['b'], ['c', 'a']]);
    expect(columns(moveWidgetTo(doc(), 'a', { sectionId: 's1', column: 0, index: 2 }))).toEqual([['b', 'a'], ['c']]);
    expect(columns(moveWidgetTo(doc(), 'b', { sectionId: 's1', column: 0, index: 0 }))).toEqual([['b', 'a'], ['c']]);
    expect(columns(moveWidgetTo(doc(), 'c', { sectionId: 's1', column: 0 }))).toEqual([['a', 'b', 'c'], []]);
  });
});

describe('setLayout', () => {
  it('keeps every widget when columns go away, and adds empty ones when they arrive', () => {
    expect(columns(setLayout(doc(), 's1', 'one'))).toEqual([['a', 'b', 'c']]);
    expect(columns(setLayout(doc(), 's1', 'three'))).toEqual([['a', 'b'], ['c'], []]);
    expect(columns(setLayout(setLayout(doc(), 's1', 'four'), 's1', 'two'))).toEqual([['a', 'b'], ['c']]);
    expect(columns(setLayout(doc(), 's1', 'split'))).toEqual([['a', 'b', 'c']]);
  });
});

describe('withFreshIds', () => {
  it('shares no id with the document it copies', () => {
    const original = documentIds(doc());
    const copy = documentIds(withFreshIds(doc()));
    expect(copy).toHaveLength(original.length);
    expect(copy.filter((id) => original.includes(id))).toEqual([]);
  });
});
