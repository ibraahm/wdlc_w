'use client';

import { useState } from 'react';
import { useAction } from '@/lib/use-action';
import { useSavedFlash } from '@/lib/use-saved-flash';
import type { NavItem } from '@/features/navigation/types';
import { useConfirm } from '@/components/ui/use-feedback';
import { createNavItemAction, updateNavItemAction, deleteNavItemAction } from '@/features/navigation/actions';
import { Button } from '@/components/ui/Button';
import { SaveButton } from '@/components/ui/SaveButton';
import { Card } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { ErrorText } from '@/components/ui/ErrorText';
import { Tabs } from '@/components/ui/Tabs';
import { Switch } from '@/components/ui/Switch';
import { cx } from '@/components/ui/cx';

type Loc = 'HEADER' | 'UTILITY' | 'FOOTER';

const TABS: { id: Loc; label: string; blurb: string }[] = [
  { id: 'HEADER', label: 'Header menu', blurb: 'The main navigation bar. Top-level items may have dropdown sub-items.' },
  { id: 'UTILITY', label: 'Utility bar', blurb: 'The small links above the main menu (Licenses, Contact, etc.).' },
  { id: 'FOOTER', label: 'Footer', blurb: 'Footer link columns. Group items by giving them the same Column name.' },
];
// One grid for the header row and every item row, so the columns line up.
// Below `lg` the fields stack two to a row with their labels shown.
const rowGrid = (withColumn: boolean) =>
  cx(
    'grid grid-cols-2 items-end gap-x-3 gap-y-3 lg:items-center',
    withColumn ? 'lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_minmax(0,1.4fr)_84px_264px]' : 'lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_84px_264px]',
  );

function ItemEditor({
  item,
  showColumn,
  indent = false,
}: {
  item: NavItem;
  showColumn: boolean;
  indent?: boolean;
}) {
  const [label, setLabel] = useState(item.label);
  const [href, setHref] = useState(item.href);
  const [column, setColumn] = useState(item.column ?? '');
  const [order, setOrder] = useState(item.order);
  const [saved, flashSaved] = useSavedFlash();
  const { run, pending, error, setError } = useAction();
  const confirmDialog = useConfirm();

  const dirty =
    label !== item.label ||
    href !== item.href ||
    order !== item.order ||
    (showColumn && (column ?? '') !== (item.column ?? ''));

  function save() {
    run(
      () =>
        updateNavItemAction(item.id, {
          label,
          href,
          order: Number(order) || 0,
          ...(showColumn ? { column: column.trim() || null } : {}),
        }),
      { onDone: flashSaved },
    );
  }

  function toggleVisible() {
    run(() => updateNavItemAction(item.id, { visible: !item.visible }));
  }

  async function remove() {
    if (!(await confirmDialog({ title: 'Delete menu item', message: `Delete "${item.label}"${item.children?.length ? ' and its sub-items' : ''}?`, danger: true, confirmLabel: 'Delete' }))) return;
    run(() => deleteNavItemAction(item.id));
  }

  return (
    <div className="px-5 py-2.5">
      <div className={rowGrid(showColumn)}>
        <Field label="Label" labelHidden="desktop" className={cx('col-span-2 lg:col-span-1', indent && 'lg:pl-6')} value={label} onChange={(e) => setLabel(e.target.value)} />
        <Field label="Link (href)" labelHidden="desktop" className="col-span-2 lg:col-span-1" value={href} onChange={(e) => setHref(e.target.value)} placeholder="/about" />
        {showColumn && (
          <Field label="Column" labelHidden="desktop" value={column} onChange={(e) => setColumn(e.target.value)} placeholder="Services" />
        )}
        <Field label="Order" labelHidden="desktop" className={cx(!showColumn && 'col-span-2 lg:col-span-1')} controlClassName="max-lg:w-24" type="number" value={order} onChange={(e) => setOrder(Number(e.target.value))} />
        <div className="col-span-2 flex flex-wrap items-center gap-1 lg:col-span-1 lg:justify-end">
          <SaveButton size="sm" dirty={dirty} pending={pending} saved={saved} onClick={save} />
          <span className="px-2">
            <Switch checked={item.visible} onChange={toggleVisible} disabled={pending} label={item.visible ? 'Visible' : 'Hidden'} />
          </span>
          <Button variant="quiet" size="sm" destructive onClick={remove} disabled={pending}>
            Delete
          </Button>
        </div>
      </div>
      <ErrorText className="mt-2">{error}</ErrorText>
    </div>
  );
}

function AddItemForm({
  location,
  parentId,
  showColumn,
  compact,
}: {
  location: Loc;
  parentId?: string;
  showColumn: boolean;
  compact?: boolean;
}) {
  const [label, setLabel] = useState('');
  const [href, setHref] = useState('');
  const [column, setColumn] = useState('');
  const { run, pending, error, setError } = useAction();

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!label.trim() || !href.trim()) {
      setError('Label and link are required.');
      return;
    }
    run(
      () =>
        createNavItemAction({
          label: label.trim(),
          href: href.trim(),
          location,
          parentId: parentId ?? null,
          ...(showColumn ? { column: column.trim() || null } : {}),
        }),
      { onDone: () => { setLabel(''); setHref(''); setColumn(''); } },
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
      <Field label="Label" labelHidden={compact} className="min-w-[140px] flex-1" placeholder="Label" value={label} onChange={(e) => setLabel(e.target.value)} />
      <Field label="Link (href)" labelHidden={compact} className="min-w-[140px] flex-1" placeholder="/path" value={href} onChange={(e) => setHref(e.target.value)} />
      {showColumn && (
        <Field label="Column" labelHidden={compact} className="w-36" placeholder="Column" value={column} onChange={(e) => setColumn(e.target.value)} />
      )}
      <Button type="submit" variant={compact ? 'secondary' : 'primary'} disabled={pending}>
        {pending ? 'Adding…' : compact ? 'Add sub-item' : 'Add item'}
      </Button>
      <ErrorText className="w-full">{error}</ErrorText>
    </form>
  );
}

export default function NavigationManager({ items }: { items: NavItem[] }) {
  const [tab, setTab] = useState<Loc>('HEADER');

  const current = TABS.find((t) => t.id === tab)!;
  const forLoc = items.filter((i) => i.location === tab).sort((a, b) => a.order - b.order);
  const showColumn = tab === 'FOOTER';
  const allowChildren = tab === 'HEADER';

  return (
    <div className="space-y-5">
      <div>
        <Tabs
          label="Menu location"
          className="border-b"
          value={tab}
          onChange={setTab}
          items={TABS.map((t) => ({ id: t.id, label: t.label, count: items.filter((i) => i.location === t.id).length }))}
        />
        <p className="mt-4 text-base text-muted">{current.blurb}</p>
      </div>

      <Card flush>
        {forLoc.length === 0 ? (
          <p className="empty-note">No items yet - add one below.</p>
        ) : (
          <>
            <div className={cx(rowGrid(showColumn), 'hidden border-b bg-sunken px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-muted lg:grid')} aria-hidden="true">
              <span>Label</span>
              <span>Link (href)</span>
              {showColumn && <span>Column</span>}
              <span>Order</span>
              <span />
            </div>
            <ul className="divide-y divide-line">
              {forLoc.map((item) => (
                <li key={item.id}>
                  <ItemEditor item={item} showColumn={showColumn} />
                  {allowChildren && (
                    <>
                      {item.children?.map((child) => (
                        <ItemEditor key={child.id} item={child} showColumn={false} indent />
                      ))}
                      <details className="-mt-1 px-5 pb-2 lg:pl-11">
                        <summary className="btn btn-quiet btn-sm list-none [&::-webkit-details-marker]:hidden">+ Sub-item</summary>
                        <div className="mt-2">
                          <AddItemForm location={tab} parentId={item.id} showColumn={false} compact />
                        </div>
                      </details>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>

      <Card title={`Add a new ${tab === 'HEADER' ? 'top-level menu item' : tab === 'FOOTER' ? 'footer link' : 'utility link'}`}>
        <AddItemForm location={tab} showColumn={showColumn} />
      </Card>

      <p className="text-sm text-muted">
        Changes appear on the public site within ~60 seconds (page cache). Lower “Order” numbers show first.
      </p>
    </div>
  );
}
