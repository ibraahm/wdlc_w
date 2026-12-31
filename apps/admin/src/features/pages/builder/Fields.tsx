'use client';

import { useState } from 'react';
import { Checkbox } from '@/components/ui/Checkbox';
import { Field } from '@/components/ui/Field';
import { cx } from '@/components/ui/cx';
import { NUMBER_FIELDS, type FieldDef } from '../catalog';
import { LINKS_LIST_ID, RichText } from './RichText';
import { plainText } from './rich-html';

// Draws the editing form for a block or widget from its field definitions
// (catalog.ts). A change reports the fields that changed; `stamp` says which
// field, so a run of typing there undoes as one step.

type Values = Record<string, unknown>;
type OnChange = (patch: Values, stamp: string) => void;

const text = (value: unknown) => (typeof value === 'string' ? value : value === undefined || value === null ? '' : String(value));

function ListField({ def, items, onChange }: {
  def: Extract<FieldDef, { kind: 'list' }>;
  items: unknown[];
  onChange: (items: unknown[], stamp: string) => void;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const stamp = (i: number, name: string) => `${def.name}.${i}.${name}`;
  const structure = `${def.name}:items`;
  const full = def.max !== undefined && items.length >= def.max;

  function move(from: number, to: number) {
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    [next[from], next[to]] = [next[to], next[from]];
    onChange(next, structure);
    setOpen((o) => (o === from ? to : o === to ? from : o));
  }

  const tools = (i: number) => (
    <span className="repeat-tools">
      <button type="button" className="icon-btn" aria-label={`Move ${def.item} ${i + 1} up`} title="Move up" disabled={i === 0} onClick={() => move(i, i - 1)}>↑</button>
      <button type="button" className="icon-btn" aria-label={`Move ${def.item} ${i + 1} down`} title="Move down" disabled={i === items.length - 1} onClick={() => move(i, i + 1)}>↓</button>
      <button type="button" className="icon-btn icon-btn-danger" aria-label={`Remove ${def.item} ${i + 1}`} title="Remove" onClick={() => { onChange(items.filter((_, j) => j !== i), structure); setOpen(null); }}>×</button>
    </span>
  );

  return (
    <fieldset className="repeat">
      <legend className="field-label">{def.label}</legend>
      {items.map((item, i) => (def.strings ? (
        <div key={i} className="repeat-line">
          <RichText inline label={`${def.item} ${i + 1}`} value={text(item)} onChange={(html) => onChange(items.map((it, j) => (j === i ? html : it)), stamp(i, 'text'))} />
          {tools(i)}
        </div>
      ) : (
        <div key={i} className={cx('repeat-item', open === i && 'repeat-item-open')}>
          <div className="repeat-head">
            <button type="button" className="repeat-title" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
              <span aria-hidden="true">{open === i ? '▾' : '▸'}</span>
              <span className="truncate">{plainText(text((item as Values)[def.titleOf])) || `${def.item} ${i + 1}`}</span>
            </button>
            {tools(i)}
          </div>
          {open === i && (
            <div className="repeat-body">
              <Fields
                fields={def.fields} values={item as Values}
                onChange={(patch, s) => onChange(items.map((it, j) => (j === i ? merge(it as Values, patch) : it)), stamp(i, s))}
              />
            </div>
          )}
        </div>
      )))}
      <button
        type="button" className="btn btn-secondary btn-sm btn-block" disabled={full}
        onClick={() => { onChange([...items, def.create()], structure); if (!def.strings) setOpen(items.length); }}
      >
        {full ? `No more than ${def.max}` : `Add a ${def.item}`}
      </button>
    </fieldset>
  );
}

/** `patch` laid over `values`; a field patched to nothing is removed. */
export function merge(values: Values, patch: Values): Values {
  const next = { ...values, ...patch };
  for (const [key, value] of Object.entries(patch)) if (value === undefined || value === '' || value === false) delete next[key];
  return next;
}

export function Fields({ fields, values, onChange }: { fields: readonly FieldDef[]; values: Values; onChange: OnChange }) {
  return (
    <div className="space-y-4">
      {fields.map((def) => {
        const value = values[def.name];
        const set = (next: unknown) => onChange({ [def.name]: next }, def.name);
        switch (def.kind) {
          case 'text':
            return <Field key={def.name} label={def.label} help={def.help} placeholder={def.placeholder} value={text(value)} onChange={(e) => set(e.target.value)} />;
          case 'url':
            return (
              <Field
                key={def.name} label={def.label} help={def.help} placeholder={def.placeholder ?? '/us/… or https://…'}
                controlClassName="font-mono" list={LINKS_LIST_ID} value={text(value)} onChange={(e) => set(e.target.value.trim())}
              />
            );
          case 'textarea':
            return <Field key={def.name} as="textarea" rows={3} label={def.label} help={def.help} placeholder={def.placeholder} value={text(value)} onChange={(e) => set(e.target.value)} />;
          case 'rich':
          case 'inline':
            return (
              <div key={def.name}>
                <span className="field-label">{def.label}</span>
                <RichText label={def.label} inline={def.kind === 'inline'} value={text(value)} onChange={set} />
                {def.help && <p className="field-help">{def.help}</p>}
              </div>
            );
          case 'select':
            return (
              <Field
                key={def.name} as="select" label={def.label} help={def.help} value={text(value)}
                onChange={(e) => set(e.target.value === '' ? undefined : NUMBER_FIELDS.has(def.name) ? Number(e.target.value) : e.target.value)}
              >
                {def.options.map(([option, label]) => <option key={option} value={option}>{label}</option>)}
                {/* A value set outside this list (a built-in page's own spacing) stays selectable. */}
                {text(value) !== '' && !def.options.some(([option]) => option === text(value)) && (
                  <option value={text(value)}>{NUMBER_FIELDS.has(def.name) ? `${text(value)} px` : text(value)}</option>
                )}
              </Field>
            );
          case 'group': {
            const inner = (value && typeof value === 'object' ? value : {}) as Values;
            return (
              <fieldset key={def.name} className="repeat-item">
                <legend className="field-label ml-3 px-1">{def.label}</legend>
                <div className="px-3 pb-3">
                  <Fields
                    fields={def.fields} values={inner}
                    onChange={(patch, stamp) => {
                      const next = merge(inner, patch);
                      onChange({ [def.name]: Object.keys(next).length ? next : undefined }, `${def.name}.${stamp}`);
                    }}
                  />
                </div>
              </fieldset>
            );
          }
          case 'toggle':
            return (
              <div key={def.name}>
                <Checkbox label={def.label} checked={value === true} onChange={(e) => set(e.target.checked ? true : undefined)} />
                {def.help && <p className="field-help mt-0">{def.help}</p>}
              </div>
            );
          case 'list':
            return <ListField key={def.name} def={def} items={Array.isArray(value) ? value : []} onChange={(items, stamp) => onChange({ [def.name]: items }, stamp)} />;
          default:
            return null;
        }
      })}
    </div>
  );
}
