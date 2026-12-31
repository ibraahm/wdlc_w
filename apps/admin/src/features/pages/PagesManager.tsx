'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { SEO_DESCRIPTION_MAX, SEO_TITLE_MAX } from '@wdlc/shared/pages/api';
import { SITES, pagePath, slugOfPath, slugProblem, slugify, sitePrefix, type SiteId } from '@wdlc/shared/pages/paths';
import { PageHeader, type PageHead } from '@/components/page';
import RowMenu from '@/components/RowMenu';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card, EmptyState, Toolbar } from '@/components/ui/Card';
import { Checkbox } from '@/components/ui/Checkbox';
import { Field } from '@/components/ui/Field';
import { Badge, type Tone } from '@/components/ui/Status';
import { Switch } from '@/components/ui/Switch';
import { FROM_LG, FROM_MD, Table } from '@/components/ui/Table';
import { Tabs } from '@/components/ui/Tabs';
import { useConfirm, useToast } from '@/components/ui/use-feedback';
import { cx } from '@/components/ui/cx';
import type { ActionResult } from '@/lib/action';
import { timeAgo } from '@/lib/format';
import { pageBuilderPath } from '@/lib/paths';
import { useBulkSelection } from '@/lib/use-bulk-selection';
import {
  createPageAction, deletePagesAction, duplicatePageAction, openPageAction, previewLinkAction, resetPageAction, restorePagesAction,
  savePageSettingsAction, setPagesLiveAction, trashPagesAction, type SettingsInput,
} from './actions';
import { inTab, tabCounts, takenPaths, type PageRow, type PageTab } from './rows';
import { PAGE_TEMPLATES } from './templates';

const STATE: Record<PageRow['state'], { label: string; tone: Tone }> = {
  live: { label: 'Live', tone: 'success' },
  scheduled: { label: 'Scheduled', tone: 'info' },
  draft: { label: 'Draft', tone: 'neutral' },
  off: { label: 'Switched off', tone: 'warning' },
  trash: { label: 'In trash', tone: 'danger' },
};

const TAB_LABELS: Record<PageTab, string> = { all: 'All', live: 'Live', scheduled: 'Scheduled', draft: 'Drafts', off: 'Switched off', trash: 'Trash' };

const scheduledFor = (iso: string) => new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

// ── New page ─────────────────────────────────────────────────────────────────

function NewPageForm({ taken, busy, onCreate, onCancel }: {
  taken: string[];
  busy: boolean;
  onCreate: (input: { title: string; site: SiteId; slug: string; templateId: string }) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState('');
  const [site, setSite] = useState<SiteId>('us');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [templateId, setTemplateId] = useState(PAGE_TEMPLATES[1].id);
  const problem = slug ? slugProblem(site, slug, taken) : '';

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !slug || problem) return;
    onCreate({ title, site, slug, templateId });
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        <Field
          label="Title *" value={title} required autoFocus maxLength={120} placeholder="e.g. Holiday hours"
          onChange={(e) => { setTitle(e.target.value); if (!slugTouched) setSlug(slugify(e.target.value)); }}
        />
        <Field as="select" label="Part of the website" value={site} onChange={(e) => setSite(e.target.value as SiteId)}>
          {SITES.map((s) => <option key={s.id} value={s.id}>{s.label} ({s.prefix})</option>)}
        </Field>
        <Field
          label="Address *" className="md:col-span-2" controlClassName="font-mono" value={slug} required
          onChange={(e) => { setSlugTouched(true); setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9/-]/g, '-')); }}
          onBlur={() => setSlug((s) => slugify(s))}
          error={problem}
          help={<>The page will be at <code>{pagePath(site, slug || '…')}</code>. A slash puts it under another page: <code>agents/training</code>.</>}
        />
      </div>

      <fieldset>
        <legend className="field-label">Start from</legend>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PAGE_TEMPLATES.map((t) => (
            <label key={t.id} className={cx('choice-card', templateId === t.id && 'choice-card-on')}>
              <input type="radio" name="template" className="sr-only" checked={templateId === t.id} onChange={() => setTemplateId(t.id)} />
              <span className="cell-title">{t.name}</span>
              <span className="cell-sub">{t.description}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="form-actions">
        <Button type="submit" disabled={busy || !title.trim() || !slug || !!problem}>{busy ? 'Creating…' : 'Create and open the builder'}</Button>
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <span className="text-sm text-muted">The page starts as a draft. Nobody sees it until you publish.</span>
      </div>
    </form>
  );
}

// ── Quick edit ───────────────────────────────────────────────────────────────

function QuickEdit({ row, taken, busy, onSave, onCancel }: {
  row: PageRow;
  taken: string[];
  busy: boolean;
  onSave: (input: SettingsInput) => void;
  onCancel: () => void;
}) {
  const builtIn = row.builtIn;
  const [title, setTitle] = useState(row.name);
  const [slug, setSlug] = useState(slugOfPath(row.path));
  const [seoTitle, setSeoTitle] = useState(row.seoTitle);
  const [seoDescription, setSeoDescription] = useState(row.seoDescription);
  const [noindex, setNoindex] = useState(row.noindex);
  const problem = builtIn || pagePath(row.site, slug) === row.path ? '' : slugProblem(row.site, slug, taken);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (problem) return;
    onSave({ ...(builtIn ? {} : { title, site: row.site, slug }), seoTitle, seoDescription, noindex });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {!builtIn && (
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Title" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={120} />
          <Field
            label="Address" controlClassName="font-mono" value={slug} error={problem}
            onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9/-]/g, '-'))}
            onBlur={() => setSlug((s) => slugify(s))}
            help={<>Under <code>{sitePrefix(row.site)}/</code>. Changing it breaks links to the old address.</>}
          />
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <Field
          label="Title for search engines and the browser tab" value={seoTitle} maxLength={SEO_TITLE_MAX}
          onChange={(e) => setSeoTitle(e.target.value)} placeholder={builtIn?.title ?? row.name}
          help={`${seoTitle.length}/${SEO_TITLE_MAX}. Leave empty to use ${builtIn ? 'the page’s own' : 'the page title'}.`}
        />
        <Field
          as="textarea" rows={3} label="Description for search results" value={seoDescription} maxLength={SEO_DESCRIPTION_MAX}
          onChange={(e) => setSeoDescription(e.target.value)} placeholder={builtIn?.description ?? 'One or two sentences about the page.'}
          help={`${seoDescription.length}/${SEO_DESCRIPTION_MAX}`}
        />
      </div>
      <Checkbox label="Ask search engines not to list this page" checked={noindex} onChange={(e) => setNoindex(e.target.checked)} />
      <div className="form-actions">
        <Button type="submit" disabled={busy || !!problem}>{busy ? 'Saving…' : 'Save'}</Button>
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}

// ── The list ─────────────────────────────────────────────────────────────────

export default function PagesManager({ rows, head, siteUrl }: { rows: PageRow[]; head: PageHead; siteUrl: string }) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const [pending, startTransition] = useTransition();
  const { picked, toggle, setAll, clear, runBulk, pending: bulkPending } = useBulkSelection('page');
  const [tab, setTab] = useState<PageTab>('all');
  const [search, setSearch] = useState('');
  const [site, setSite] = useState<SiteId | ''>('');
  const [kind, setKind] = useState<'' | 'built-in' | 'made'>('');
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState('');

  const counts = useMemo(() => tabCounts(rows), [rows]);
  const taken = useMemo(() => takenPaths(rows), [rows]);
  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) =>
      inTab(r, tab) &&
      (!site || r.site === site) &&
      (!kind || (kind === 'built-in') === !!r.builtIn) &&
      (!q || r.name.toLowerCase().includes(q) || r.path.includes(q)));
  }, [rows, tab, search, site, kind]);
  const tabs = (Object.keys(TAB_LABELS) as PageTab[])
    .filter((t) => t === 'all' || t === tab || counts[t] > 0)
    .map((t) => ({ id: t, label: TAB_LABELS[t], count: counts[t] }));

  const busy = pending || bulkPending;
  const pickedRows = shown.filter((r) => picked.has(r.rowKey));
  const allPicked = shown.length > 0 && pickedRows.length === shown.length;

  /** Runs one action; `after` gets what it returned. */
  function run<T>(action: () => Promise<ActionResult<T>>, done?: string, after?: (data: T) => void) {
    setError('');
    startTransition(async () => {
      const res = await action();
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (done) toast(done, 'success');
      after?.(res.data);
      router.refresh();
    });
  }

  const open = (row: PageRow) => run(() => openPageAction(row.rowKey), undefined, (id) => router.push(pageBuilderPath(id)));

  async function setLive(row: PageRow, live: boolean) {
    if (!live && row.builtIn?.required && !(await confirm({
      title: `Switch off ${row.name}?`,
      message: `${row.builtIn.required} Visitors will get “Page not found”, and its links leave the menus.`,
      confirmLabel: 'Switch it off',
      danger: true,
    }))) return;
    run(() => setPagesLiveAction([row.rowKey], live), live ? `${row.name} is live` : `${row.name} is off the site`);
  }

  async function reset(row: PageRow) {
    if (!row.id || !(await confirm({
      title: 'Reset to the original design?',
      message: `${row.name} goes back to the design built into the website. The current design stays in the page’s history.`,
      confirmLabel: 'Reset',
      danger: true,
    }))) return;
    run(() => resetPageAction(row.id!), `${row.name} is back to its original design`);
  }

  function preview(row: PageRow) {
    // Opened before the link is known, so the browser treats it as the click's own window.
    const tabWindow = window.open('', '_blank');
    run(() => previewLinkAction(row.rowKey), undefined, (url) => { if (tabWindow) tabWindow.location.href = url; });
  }

  const idsOf = (list: PageRow[]) => list.flatMap((r) => (r.id ? [r.id] : []));
  const switchable = pickedRows.filter((r) => !r.builtIn?.alwaysOn);
  const deletable = pickedRows.filter((r) => !r.builtIn);

  function menuFor(row: PageRow) {
    if (row.state === 'trash') {
      return [
        { label: 'Restore as a draft', onClick: () => run(() => restorePagesAction([row.id!]), `${row.name} restored as a draft`) },
        {
          label: 'Delete for good', danger: true,
          onClick: () => runBulk(deletePagesAction, 'Deleted', { ids: [row.id!], confirmFirst: { title: 'Delete for good', message: `Delete “${row.name}” and its history? This cannot be undone.`, confirmLabel: 'Delete', danger: true } }),
        },
      ];
    }
    return [
      { label: 'Quick edit', onClick: () => setEditing(row.rowKey) },
      ...(row.state === 'live' && siteUrl ? [{ label: 'View on the website ↗', onClick: () => { window.open(`${siteUrl}${row.path}`, '_blank', 'noopener'); } }] : []),
      { label: 'Preview ↗', onClick: () => preview(row) },
      { label: 'Duplicate', onClick: () => run(() => duplicatePageAction(row.rowKey), `Copied “${row.name}” as a draft`) },
      ...(row.redesigned || (row.builtIn && row.hasDraft) ? [{ label: 'Reset to the original design', onClick: () => reset(row), danger: true }] : []),
      ...(!row.builtIn ? [{ label: 'Move to trash', danger: true, onClick: () => run(() => trashPagesAction([row.id!]), `${row.name} moved to the trash`) }] : []),
    ];
  }

  return (
    <div className="space-y-6">
      <PageHeader {...head} actions={!creating && <Button onClick={() => setCreating(true)}>New page</Button>} />
      <Alert tone="danger">{error}</Alert>

      {creating && (
        <Card title="New page">
          <NewPageForm
            taken={taken} busy={pending} onCancel={() => setCreating(false)}
            onCreate={(input) => run(() => createPageAction(input), undefined, (id) => router.push(pageBuilderPath(id)))}
          />
        </Card>
      )}

      <Card flush>
        <div className="border-b px-3">
          <Tabs label="Pages by status" items={tabs} value={tab} onChange={(t) => { setTab(t); clear(); setEditing(null); }} />
        </div>
        <Toolbar className="border-b px-5 py-3">
          <Field label="Search" labelHidden type="search" placeholder="Search by name or address" className="w-full sm:w-72" value={search} onChange={(e) => setSearch(e.target.value)} />
          <Field as="select" label="Part of the website" labelHidden className="w-full sm:w-48" value={site} onChange={(e) => setSite(e.target.value as SiteId | '')}>
            <option value="">Both sites</option>
            {SITES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </Field>
          <Field as="select" label="Kind of page" labelHidden className="w-full sm:w-52" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
            <option value="">Built-in and made here</option>
            <option value="built-in">Built into the website</option>
            <option value="made">Made in the builder</option>
          </Field>
        </Toolbar>

        {pickedRows.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-b bg-navy-50 px-5 py-2" role="region" aria-label="Actions for the selected pages">
            <span className="mr-2 font-medium">{pickedRows.length} selected</span>
            {tab === 'trash' ? (
              <>
                <Button variant="quiet" size="sm" disabled={busy} onClick={() => runBulk(restorePagesAction, 'Restored', { ids: idsOf(pickedRows) })}>Restore</Button>
                <Button
                  variant="quiet" size="sm" destructive disabled={busy}
                  onClick={() => runBulk(deletePagesAction, 'Deleted', { ids: idsOf(pickedRows), confirmFirst: { title: 'Delete for good', message: `Delete ${pickedRows.length} page(s) and their history? This cannot be undone.`, confirmLabel: 'Delete', danger: true } })}
                >
                  Delete for good
                </Button>
              </>
            ) : (
              <>
                <Button variant="quiet" size="sm" disabled={busy} onClick={() => runBulk((keys) => setPagesLiveAction(keys, true), 'Switched on', { ids: pickedRows.map((r) => r.rowKey) })}>Switch on</Button>
                <Button
                  variant="quiet" size="sm" disabled={busy || switchable.length === 0}
                  onClick={() => runBulk((keys) => setPagesLiveAction(keys, false), 'Switched off', {
                    ids: switchable.map((r) => r.rowKey),
                    confirmFirst: { title: 'Switch pages off', message: `Take ${switchable.length} page(s) off the website? Visitors will get “Page not found” until they are switched back on.`, confirmLabel: 'Switch off', danger: true },
                  })}
                >
                  Switch off
                </Button>
                <Button
                  variant="quiet" size="sm" destructive disabled={busy || deletable.length === 0}
                  title={deletable.length === 0 ? 'Built-in pages cannot be deleted, only switched off' : undefined}
                  onClick={() => runBulk(trashPagesAction, 'Moved to trash', { ids: idsOf(deletable) })}
                >
                  Move to trash
                </Button>
              </>
            )}
            <Button variant="quiet" size="sm" onClick={clear}>Clear</Button>
            {busy && <span className="px-2 text-muted" role="status">Working…</span>}
          </div>
        )}

        {shown.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title={tab === 'trash' ? 'The trash is empty' : 'No pages match'}
              description={tab === 'trash' ? 'Pages you move to the trash wait here until you restore or delete them.' : 'Try another search, or clear the filters.'}
            />
          </div>
        ) : (
          <Table
            stack caption="Website pages"
            columns={[
              { label: 'Select', labelHidden: true, className: 'w-10' },
              { label: 'Page' },
              { label: 'Site', className: FROM_MD },
              { label: 'On the website' },
              { label: 'Last changed', className: FROM_LG },
              { label: 'Actions', className: 'text-right' },
            ]}
          >
            <tr className="row-panel">
              <td colSpan={6} className="!py-1.5">
                <Checkbox label={`Select all ${shown.length}`} className="text-sm text-muted" checked={allPicked} onChange={() => setAll(shown.map((r) => r.rowKey), !allPicked)} />
              </td>
            </tr>
            {shown.map((row) => (editing === row.rowKey ? (
              <tr key={row.rowKey} className="row-panel">
                <td colSpan={6}>
                  <p className="cell-title mb-3">{row.name} <span className="cell-sub font-mono">{row.path}</span></p>
                  <QuickEdit
                    row={row} taken={taken} busy={pending} onCancel={() => setEditing(null)}
                    onSave={(input) => run(() => savePageSettingsAction(row.rowKey, input), 'Saved', () => setEditing(null))}
                  />
                </td>
              </tr>
            ) : (
              <tr key={row.rowKey}>
                <td><Checkbox label={`Select ${row.name}`} labelHidden checked={picked.has(row.rowKey)} onChange={() => toggle(row.rowKey)} /></td>
                <td className="sm:w-full sm:max-w-0">
                  <button type="button" className="cell-title block max-w-full truncate text-left hover:underline" onClick={() => open(row)} disabled={busy || row.state === 'trash'}>
                    {row.name}
                  </button>
                  <div className="cell-sub truncate font-mono">{row.path}</div>
                  <div className="mt-1 flex flex-wrap gap-1.5 empty:hidden">
                    {row.builtIn ? <Badge>Built in</Badge> : <Badge tone="gold">Made here</Badge>}
                    {row.redesigned && <Badge tone="info">Redesigned</Badge>}
                    {row.hasDraft && row.state !== 'draft' && <Badge tone="warning">Unpublished changes</Badge>}
                    {row.noindex && <Badge>Hidden from search</Badge>}
                  </div>
                </td>
                <td className={cx(FROM_MD, 'whitespace-nowrap')}>{SITES.find((s) => s.id === row.site)?.short}</td>
                <td className="whitespace-nowrap">
                  <div className="flex items-center gap-3">
                    {row.state !== 'trash' && (
                      <Switch
                        label={`${row.name} is on the website`} labelHidden
                        checked={row.state === 'live' || row.state === 'scheduled'}
                        disabled={busy || !!row.builtIn?.alwaysOn}
                        onChange={(on) => setLive(row, on)}
                      />
                    )}
                    <span>
                      <Badge tone={STATE[row.state].tone}>{STATE[row.state].label}</Badge>
                      {row.state === 'scheduled' && row.publishAt && <span className="cell-sub block">{scheduledFor(row.publishAt)}</span>}
                      {row.builtIn?.alwaysOn && <span className="cell-sub block">Always on</span>}
                    </span>
                  </div>
                </td>
                <td className={cx(FROM_LG, 'whitespace-nowrap text-muted')}>
                  {row.updatedAt ? <>{timeAgo(row.updatedAt)}{row.updatedByName && <span className="cell-sub block max-w-[14rem] truncate">{row.updatedByName}</span>}</> : 'As shipped'}
                </td>
                <td className="text-right">
                  <div className="row-actions">
                    {row.state !== 'trash' && <Button variant="secondary" size="sm" onClick={() => open(row)} disabled={busy}>Edit</Button>}
                    <RowMenu label={`More actions for ${row.name}`} items={menuFor(row)} />
                  </div>
                </td>
              </tr>
            )))}
          </Table>
        )}
      </Card>
    </div>
  );
}
