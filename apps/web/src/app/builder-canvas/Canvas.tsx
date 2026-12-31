'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Block, PageDocument, Widget } from '@wdlc/shared/pages/blocks';
import { CANVAS_SOURCE, isBuilderMessage, type CanvasAction, type CanvasEvent } from '@wdlc/shared/pages/canvas';
import { pageModule } from '@wdlc/shared/pages/modules';
import Blocks from '@/components/blocks/Blocks';

// What the editor sees and clicks. The blocks are drawn exactly as the site
// draws them (no wrappers of our own inside the page, so the stylesheet's
// spacing rules hold); the outlines and the toolbar float above, positioned
// from each element's measured box.

type Box = { top: number; left: number; width: number; height: number };
type Entry = { label: string; parent: string | null; top: boolean };

const BLOCK_LABELS: Record<Block['type'], string> = { hero: 'Page title', section: 'Section', cta: 'Call to action', stats: 'Figures', module: 'Built-in part' };
const WIDGET_LABELS: Record<Widget['type'], string> = {
  heading: 'Heading', text: 'Text', cards: 'Cards', callout: 'Notice', checklist: 'Checklist', steps: 'Steps', accordion: 'Questions',
  facts: 'Fact table', quote: 'Statement', panel: 'Panel', buttons: 'Buttons', image: 'Image', divider: 'Divider', module: 'Built-in part',
};

function describe(blocks: PageDocument): Map<string, Entry> {
  const map = new Map<string, Entry>();
  for (const b of blocks) {
    map.set(b.id, { label: b.type === 'module' ? pageModule(b.module)?.label ?? 'Built-in part' : BLOCK_LABELS[b.type] ?? b.type, parent: null, top: true });
    if (b.type !== 'section') continue;
    for (const w of b.columns.flat()) {
      map.set(w.id, { label: w.type === 'module' ? pageModule(w.module)?.label ?? 'Built-in part' : WIDGET_LABELS[w.type] ?? w.type, parent: b.id, top: false });
    }
  }
  return map;
}

const find = (id: string | null) => (id ? document.querySelector<HTMLElement>(`[data-block="${CSS.escape(id)}"]`) : null);

function boxOf(el: HTMLElement | null): Box | null {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;
  return { top: r.top + window.scrollY, left: r.left + window.scrollX, width: r.width, height: r.height };
}

const ICONS: Record<CanvasAction | 'parent', string> = {
  up: 'M12 19V5M6 11l6-6 6 6',
  down: 'M12 5v14M6 13l6 6 6-6',
  duplicate: 'M9 9h10v10H9zM5 15V5h10',
  delete: 'M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12',
  'add-below': 'M12 5v14M5 12h14',
  parent: 'M9 14l-4-4 4-4M5 10h9a5 5 0 0 1 5 5v3',
};

function ToolButton({ icon, label, onClick }: { icon: keyof typeof ICONS; label: string; onClick: () => void }) {
  return (
    <button type="button" title={label} aria-label={label} onClick={onClick}>
      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={ICONS[icon]} />
      </svg>
    </button>
  );
}

export default function Canvas({ adminOrigin, values, modules }: {
  adminOrigin: string;
  values: Record<string, string>;
  modules: Record<string, ReactNode>;
}) {
  const [blocks, setBlocks] = useState<PageDocument | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [boxes, setBoxes] = useState<{ selected: Box | null; hover: Box | null }>({ selected: null, hover: null });
  const [framed, setFramed] = useState(true);
  const reveal = useRef(false);
  const entries = useMemo(() => describe(blocks ?? []), [blocks]);

  const post = useCallback((message: CanvasEvent) => {
    if (adminOrigin) window.parent.postMessage({ source: CANVAS_SOURCE.canvas, ...message }, adminOrigin);
  }, [adminOrigin]);

  // The document arrives from the console, and only from the console.
  useEffect(() => {
    if (window.parent === window) {
      setFramed(false);
      return;
    }
    function onMessage(event: MessageEvent) {
      if (!adminOrigin || event.origin !== adminOrigin || !isBuilderMessage(event.data)) return;
      reveal.current = event.data.reveal;
      setBlocks(event.data.blocks);
      setSelectedId(event.data.selectedId);
    }
    window.addEventListener('message', onMessage);
    post({ type: 'ready' });
    return () => window.removeEventListener('message', onMessage);
  }, [adminOrigin, post]);

  const measure = useCallback(() => {
    setBoxes({ selected: boxOf(find(selectedId)), hover: hoverId && hoverId !== selectedId ? boxOf(find(hoverId)) : null });
  }, [selectedId, hoverId]);

  useLayoutEffect(() => {
    measure();
    if (reveal.current) {
      reveal.current = false;
      find(selectedId)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [measure, blocks, selectedId]);

  // Fonts, images and the width of the frame all move the boxes.
  useEffect(() => {
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [measure]);

  // Nothing on the canvas acts as it would on the site: a click picks the
  // element under it, and links, forms and buttons stay still.
  function pick(event: React.MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    const id = (event.target as HTMLElement).closest<HTMLElement>('[data-block]')?.dataset.block ?? null;
    setSelectedId(id);
    post({ type: 'select', id });
  }

  function hover(event: React.MouseEvent) {
    setHoverId((event.target as HTMLElement).closest<HTMLElement>('[data-block]')?.dataset.block ?? null);
  }

  if (!framed) {
    return (
      <section className="page-hero">
        <div className="shell">
          <h1>Page builder preview</h1>
          <p>This page is the live preview inside the admin console&rsquo;s page builder. Open a page there to use it.</p>
        </div>
      </section>
    );
  }

  const selected = selectedId ? entries.get(selectedId) : undefined;
  const act = (action: CanvasAction) => selectedId && post({ type: 'action', action, id: selectedId });

  return (
    <>
      <style>{CANVAS_CSS}</style>
      <div
        onClickCapture={pick}
        onSubmitCapture={(e) => e.preventDefault()}
        onMouseOver={hover}
        onMouseLeave={() => setHoverId(null)}
        className="canvas-page"
      >
        {blocks && blocks.length > 0 ? (
          <Blocks blocks={blocks} values={values} modules={modules} editing />
        ) : (
          <section className="page-section">
            <div className="shell">
              <div className="canvas-empty">
                {blocks ? 'This page is empty. Add a section from the panel on the left.' : 'Loading the page…'}
              </div>
            </div>
          </section>
        )}
      </div>

      {boxes.hover && hoverId && (
        <div className="canvas-box canvas-box-hover" style={boxes.hover}>
          <span className="canvas-tag">{entries.get(hoverId)?.label}</span>
        </div>
      )}
      {boxes.selected && selected && (
        <div className="canvas-box canvas-box-selected" style={boxes.selected}>
          <div className={`canvas-tools${boxes.selected.top < 44 ? ' canvas-tools-inside' : ''}`}>
            <span>{selected.label}</span>
            {selected.parent && (
              <ToolButton icon="parent" label="Select the section this is in" onClick={() => { setSelectedId(selected.parent); post({ type: 'select', id: selected.parent }); }} />
            )}
            <ToolButton icon="up" label="Move up" onClick={() => act('up')} />
            <ToolButton icon="down" label="Move down" onClick={() => act('down')} />
            <ToolButton icon="duplicate" label="Duplicate" onClick={() => act('duplicate')} />
            <ToolButton icon="add-below" label={selected.top ? 'Add a section below' : 'Add a widget below'} onClick={() => act('add-below')} />
            <ToolButton icon="delete" label="Delete" onClick={() => act('delete')} />
          </div>
        </div>
      )}
    </>
  );
}

// Styles for the builder's own furniture only; the page inside is styled by
// globals.css like any other. Site notices are hidden: they would sit on top
// of what is being edited.
const CANVAS_CSS = `
html { overflow: auto !important; }
.ann-toggle, .ann-bar, .ann-popup, .mx-bar { display: none !important; }
.canvas-chrome { pointer-events: none; user-select: none; }
.canvas-chrome .site-header { position: static; }
.canvas-page { min-height: 40vh; cursor: default; }
.canvas-page a, .canvas-page button, .canvas-page summary, .canvas-page input, .canvas-page select, .canvas-page textarea { cursor: default; }
.canvas-page [data-module] { min-height: 24px; }
.canvas-empty { padding: 48px 24px; border: 2px dashed var(--line); border-radius: var(--radius); color: var(--muted); text-align: center; }
.canvas-box { position: absolute; z-index: 1500; pointer-events: none; }
.canvas-box-hover { outline: 1px dashed #2563eb; outline-offset: -1px; }
.canvas-box-selected { outline: 2px solid #2563eb; outline-offset: -2px; }
.canvas-tag { position: absolute; left: 0; top: 0; padding: 2px 8px; background: #2563eb; color: #fff; font: 600 11px/1.5 system-ui, sans-serif; }
.canvas-tools { position: absolute; right: 0; bottom: 100%; display: flex; align-items: center; pointer-events: auto; background: #2563eb; color: #fff; border-radius: 4px 4px 0 0; font: 600 12px/1 system-ui, sans-serif; white-space: nowrap; }
.canvas-tools-inside { bottom: auto; top: 0; border-radius: 0 0 0 4px; }
.canvas-tools span { padding: 0 10px; }
.canvas-tools button { display: grid; place-items: center; width: 30px; height: 30px; color: #fff; }
.canvas-tools button:hover { background: #1d4ed8; }
`;
