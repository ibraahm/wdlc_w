'use client';

import { useState } from 'react';
import type { Block, SectionLayout, Widget } from '@wdlc/shared/pages/blocks';
import { LAYOUT_COLUMNS } from '@wdlc/shared/pages/blocks';
import type { PageModule } from '@wdlc/shared/pages/modules';
import { BLOCKS, PALETTE_BLOCKS, PALETTE_WIDGETS, SECTION_STARTERS, WIDGETS } from '../catalog';
import { newId } from '../document';

// Everything that can be added to the page. Blocks are bands of the page;
// widgets go inside a section; built-in parts are the site's coded pieces.

function Tile({ label, hint, icon, onClick }: { label: string; hint: string; icon: string; onClick: () => void }) {
  return (
    <button type="button" className="tile" title={hint} onClick={onClick}>
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={icon} />
      </svg>
      <span>{label}</span>
    </button>
  );
}

const section = (layout: SectionLayout): Block => ({
  id: newId(), type: 'section', layout, columns: Array.from({ length: LAYOUT_COLUMNS[layout] }, () => []),
  ...(layout === 'split' ? { title: 'Section heading' } : {}),
});

export function Palette({ modules, where, onAddBlock, onAddWidget }: {
  modules: PageModule[];
  /** Where a new widget will land, in words. */
  where: string;
  onAddBlock: (block: Block) => void;
  onAddWidget: (widget: Widget) => void;
}) {
  const [search, setSearch] = useState('');
  const q = search.trim().toLowerCase();
  const match = (label: string, hint = '') => !q || label.toLowerCase().includes(q) || hint.toLowerCase().includes(q);

  const blocks = PALETTE_BLOCKS.filter((t) => t !== 'section' && match(BLOCKS[t].label, BLOCKS[t].hint));
  const starters = SECTION_STARTERS.filter(([, label]) => match(`section ${label}`, BLOCKS.section.hint));
  const widgets = PALETTE_WIDGETS.filter((t) => match(WIDGETS[t].label, WIDGETS[t].hint));
  const parts = modules.filter((m) => match(m.label, m.description));

  return (
    <div className="space-y-5">
      <input type="search" className="input" placeholder="Search what you can add" aria-label="Search what you can add" value={search} onChange={(e) => setSearch(e.target.value)} />

      {(starters.length > 0 || blocks.length > 0) && (
        <section>
          <h3 className="panel-heading">Sections</h3>
          <p className="panel-note">Full-width bands. Added below the selected one.</p>
          <div className="tiles">
            {match(BLOCKS.hero.label, BLOCKS.hero.hint) && <Tile {...BLOCKS.hero} onClick={() => onAddBlock(BLOCKS.hero.create())} />}
            {starters.map(([layout, label, icon]) => <Tile key={layout} label={label} hint={`A section: ${label.toLowerCase()}.`} icon={icon} onClick={() => onAddBlock(section(layout))} />)}
            {blocks.filter((t) => t !== 'hero').map((t) => <Tile key={t} {...BLOCKS[t]} onClick={() => onAddBlock(BLOCKS[t].create())} />)}
          </div>
        </section>
      )}

      {widgets.length > 0 && (
        <section>
          <h3 className="panel-heading">Content</h3>
          <p className="panel-note">{where}</p>
          <div className="tiles">
            {widgets.map((t) => <Tile key={t} {...WIDGETS[t]} onClick={() => onAddWidget(WIDGETS[t].create())} />)}
          </div>
        </section>
      )}

      {parts.length > 0 && (
        <section>
          <h3 className="panel-heading">Built-in parts</h3>
          <p className="panel-note">Pieces of the site made in code: you place them, a developer changes what is inside.</p>
          <ul className="space-y-2">
            {parts.map((m) => (
              <li key={m.key}>
                <button
                  type="button" className="part"
                  onClick={() => (m.placement === 'block' ? onAddBlock({ id: newId(), type: 'module', module: m.key }) : onAddWidget({ id: newId(), type: 'module', module: m.key }))}
                >
                  <span className="font-medium">{m.label}</span>
                  <span className="text-sm text-muted">{m.description}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {starters.length + blocks.length + widgets.length + parts.length === 0 && <p className="empty-note">Nothing matches “{search}”.</p>}
    </div>
  );
}
