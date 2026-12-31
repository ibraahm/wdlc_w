'use client';

import { useState } from 'react';
import type { PageDocument, Widget } from '@wdlc/shared/pages/blocks';
import { cx } from '@/components/ui/cx';
import { BLOCKS, WIDGETS, nodeLabel } from '../catalog';
import type { WidgetTarget } from '../document';

// The page as an outline: its blocks, each section's columns, and the widgets
// in them. Click to select; drag a row onto another to move it there.

type Drag = { id: string; kind: 'block' | 'widget' };
const DRAG_TYPE = 'application/x-wdlc-node';

function Icon({ path }: { path: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-muted" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

export function Layers({ doc, selectedId, onSelect, onMoveBlock, onMoveWidget, onAddTo }: {
  doc: PageDocument;
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** Put the block before the block at `index`. */
  onMoveBlock: (id: string, index: number) => void;
  onMoveWidget: (id: string, target: WidgetTarget) => void;
  /** Open the palette with new widgets aimed at this column. */
  onAddTo: (target: WidgetTarget) => void;
}) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const [over, setOver] = useState<string | null>(null);

  const draggable = (item: Drag) => ({
    draggable: true,
    onDragStart: (e: React.DragEvent) => {
      e.dataTransfer.setData(DRAG_TYPE, item.id);
      e.dataTransfer.effectAllowed = 'move';
      setDrag(item);
    },
    onDragEnd: () => { setDrag(null); setOver(null); },
  });

  /** Makes an element a place to drop `kind`; `zone` names it for the highlight. */
  const dropZone = (kind: Drag['kind'], zone: string, drop: (id: string) => void) => ({
    onDragOver: (e: React.DragEvent) => {
      if (drag?.kind !== kind) return;
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = 'move';
      setOver(zone);
    },
    onDragLeave: () => setOver((o) => (o === zone ? null : o)),
    onDrop: (e: React.DragEvent) => {
      if (drag?.kind !== kind) return;
      e.preventDefault();
      e.stopPropagation();
      drop(drag.id);
      setDrag(null);
      setOver(null);
    },
  });

  const row = (node: PageDocument[number] | Widget, top: boolean) => {
    const { kind, text } = nodeLabel(node, top);
    const entry = top ? BLOCKS[node.type as keyof typeof BLOCKS] : WIDGETS[node.type as keyof typeof WIDGETS];
    return (
      <>
        <span className="layer-grip" aria-hidden="true">⋮⋮</span>
        <Icon path={entry?.icon ?? 'M4 4h16v16H4z'} />
        <span className="min-w-0 truncate"><span className="font-medium">{kind}</span>{text && <span className="text-muted"> · {text}</span>}</span>
      </>
    );
  };

  if (doc.length === 0) return <p className="empty-note">Nothing on the page yet. Add a section from the Add tab.</p>;

  return (
    <ul className="layers" aria-label="Page outline">
      {doc.map((block, index) => (
        <li key={block.id} {...dropZone('block', `b:${block.id}`, (id) => onMoveBlock(id, index))} className={cx(over === `b:${block.id}` && 'layer-drop')}>
          <button type="button" className={cx('layer', block.id === selectedId && 'layer-on')} aria-current={block.id === selectedId || undefined} onClick={() => onSelect(block.id)} {...draggable({ id: block.id, kind: 'block' })}>
            {row(block, true)}
          </button>
          {block.type === 'section' && (
            <div className="layer-children">
              {block.columns.map((widgets, column) => {
                const zone = `c:${block.id}:${column}`;
                return (
                  <div key={column} {...dropZone('widget', zone, (id) => onMoveWidget(id, { sectionId: block.id, column }))} className={cx('layer-column', over === zone && 'layer-drop-in')}>
                    {block.columns.length > 1 && <p className="layer-column-name">Column {column + 1}</p>}
                    <ul>
                      {widgets.map((widget, at) => (
                        <li key={widget.id} {...dropZone('widget', `w:${widget.id}`, (id) => onMoveWidget(id, { sectionId: block.id, column, index: at }))} className={cx(over === `w:${widget.id}` && 'layer-drop')}>
                          <button type="button" className={cx('layer', widget.id === selectedId && 'layer-on')} aria-current={widget.id === selectedId || undefined} onClick={() => onSelect(widget.id)} {...draggable({ id: widget.id, kind: 'widget' })}>
                            {row(widget, false)}
                          </button>
                        </li>
                      ))}
                    </ul>
                    <button type="button" className="layer-add" onClick={() => onAddTo({ sectionId: block.id, column })}>+ Add here</button>
                  </div>
                );
              })}
            </div>
          )}
        </li>
      ))}
      {/* Below the last block: the end of the page. */}
      <li {...dropZone('block', 'b:end', (id) => onMoveBlock(id, doc.length))} className={cx('h-6', over === 'b:end' && 'layer-drop')} aria-hidden="true" />
    </ul>
  );
}
