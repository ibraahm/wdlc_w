'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  SEO_DESCRIPTION_MAX, SEO_TITLE_MAX, pageState, type AdminPageDetail, type PageRevision, type PageState,
} from '@wdlc/shared/pages/api';
import type { Block, PageDocument, SectionLayout, Widget } from '@wdlc/shared/pages/blocks';
import type { BuiltInPage } from '@wdlc/shared/pages/built-in';
import { CANVAS_PATH, CANVAS_SOURCE, isCanvasMessage, type BuilderMessage, type CanvasAction } from '@wdlc/shared/pages/canvas';
import { modulesFor, pageModule } from '@wdlc/shared/pages/modules';
import { pagePath, siteLabel, sitePrefix, slugOfPath, slugProblem, slugify, type SiteId } from '@wdlc/shared/pages/paths';
import RowMenu from '@/components/RowMenu';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Field } from '@/components/ui/Field';
import { Badge, type Tone } from '@/components/ui/Status';
import { Tabs } from '@/components/ui/Tabs';
import { useConfirm, useToast } from '@/components/ui/use-feedback';
import { cx } from '@/components/ui/cx';
import type { ActionResult } from '@/lib/action';
import { formatShortDateTime } from '@/lib/format';
import { paths } from '@/lib/paths';
import {
  discardDraftAction, listRevisionsAction, loadRevisionAction, previewLinkAction, publishPageAction, resetPageAction, saveDraftAction,
  setPagesLiveAction, trashPagesAction, type SettingsInput,
} from '../actions';
import { BLOCK_ADVANCED, WIDGET_ADVANCED, entryFor, nodeLabel } from '../catalog';
import {
  duplicateNode, insertBlock, insertWidget, locate, moveBlockTo, moveNode, moveWidgetTo, newId, nodeOf, patchNode, removeNode, sameDocument,
  setLayout, widgetTargetFor, type WidgetTarget,
} from '../document';
import { Fields } from './Fields';
import { Layers } from './Layers';
import { Palette } from './Palette';
import { LINKS_LIST_ID } from './RichText';
import { useDocument } from './use-document';

type Panel = 'add' | 'edit' | 'layers' | 'page' | 'history';
type Device = 'desktop' | 'tablet' | 'phone';

const DEVICES: Record<Device, { label: string; width: number; icon: string }> = {
  desktop: { label: 'Desktop', width: 1280, icon: 'M3 5h18v11H3zM8 20h8M12 16v4' },
  tablet: { label: 'Tablet', width: 820, icon: 'M6 3h12v18H6zM11 18h2' },
  phone: { label: 'Phone', width: 390, icon: 'M8 3h8v18H8zM11 18h2' },
};

const STATE: Record<PageState, { label: string; tone: Tone }> = {
  live: { label: 'Live', tone: 'success' },
  scheduled: { label: 'Scheduled', tone: 'info' },
  draft: { label: 'Draft', tone: 'neutral' },
  off: { label: 'Switched off', tone: 'warning' },
  trash: { label: 'In trash', tone: 'danger' },
};

const REVISION_KIND: Record<PageRevision['kind'], string> = { PUBLISH: 'Published', DRAFT: 'Draft saved', RESTORE: 'Restored', RESET: 'Before reset' };

/** A datetime-local value for an ISO time, in the viewer's time zone. */
const toLocalInput = (iso: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

const typing = (target: EventTarget | null) => {
  const el = target as HTMLElement | null;
  return !!el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));
};

function ToolIcon({ path }: { path: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

export default function PageBuilder({ page: loaded, initialDoc, original, builtIn, links, taken, webUrl }: {
  page: AdminPageDetail;
  /** What the builder opens with: the saved draft, else what is live, else the page's coded design. */
  initialDoc: PageDocument;
  /** A built-in page's coded design, for "is this still as shipped?". */
  original: PageDocument | null;
  builtIn: BuiltInPage | null;
  /** Every page of the site, offered wherever a link is typed. */
  links: { path: string; label: string }[];
  /** Addresses other pages use. */
  taken: string[];
  /** The public site's address, '' when not configured. */
  webUrl: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const [busy, startTransition] = useTransition();

  const [page, setPage] = useState(loaded);
  const { doc, apply, undo, redo, canUndo, canRedo } = useDocument(initialDoc);
  const [savedDoc, setSavedDoc] = useState(initialDoc);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [panel, setPanel] = useState<Panel>('add');
  const [target, setTarget] = useState<WidgetTarget | null>(null);
  const [device, setDevice] = useState<Device>('desktop');
  const [error, setError] = useState('');

  const site: SiteId = builtIn?.site ?? (page.path.startsWith('/company') ? 'company' : 'us');
  const savedSettings = useMemo<SettingsInput>(() => ({
    title: page.title, site, slug: slugOfPath(page.path), seoTitle: page.seoTitle ?? '', seoDescription: page.seoDescription ?? '', noindex: page.noindex,
  }), [page, site]);
  const [settings, setSettings] = useState(savedSettings);
  const [publishAt, setPublishAt] = useState(toLocalInput(page.publishAt));
  const [revisions, setRevisions] = useState<PageRevision[] | null>(null);

  const state = pageState(page);
  const docDirty = !sameDocument(doc, savedDoc);
  const settingsDirty = JSON.stringify(settings) !== JSON.stringify(savedSettings);
  const dirty = docDirty || settingsDirty;
  const slugError = builtIn || pagePath(site, settings.slug ?? '') === page.path ? '' : slugProblem(site, settings.slug ?? '', taken);
  const scheduleAt = publishAt && new Date(publishAt).getTime() > Date.now() ? new Date(publishAt).toISOString() : null;
  const asShipped = !!original && sameDocument(doc, original);
  // Something to publish: edits here, a saved draft, or a page that is not on the site yet.
  const canPublish = dirty || page.hasDraft || state === 'draft' || state === 'off' || (!!scheduleAt !== (state === 'scheduled'));

  const selected = nodeOf(doc, selectedId);
  const selectedAt = locate(doc, selectedId);
  const selectedTop = selectedAt?.kind === 'block';

  // ── Canvas ────────────────────────────────────────────────────────────────

  const frame = useRef<HTMLIFrameElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const reveal = useRef(false);
  const [ready, setReady] = useState(false);
  const [stalled, setStalled] = useState(false);
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });
  const webOrigin = useMemo(() => { try { return new URL(webUrl).origin; } catch { return ''; } }, [webUrl]);
  const canvasSrc = webOrigin ? `${webOrigin}${CANVAS_PATH}?site=${site}${builtIn ? `&page=${builtIn.key}` : ''}` : '';

  const select = useCallback((id: string | null, fromCanvas = false) => {
    reveal.current = !fromCanvas;
    setSelectedId(id);
    if (id) setPanel('edit');
  }, []);

  const act = useCallback((action: CanvasAction, id: string) => {
    if (action === 'up' || action === 'down') apply((d) => moveNode(d, id, action === 'up' ? -1 : 1));
    else if (action === 'delete') { apply((d) => removeNode(d, id)); setSelectedId(null); setPanel('layers'); }
    else if (action === 'duplicate') {
      const copyId = newId();
      apply((d) => {
        const result = duplicateNode(d, id);
        return result.id ? patchNode(result.doc, result.id, { id: copyId }) : d;
      });
      select(copyId);
    } else {
      // add-below: new content goes after this element.
      reveal.current = false;
      setSelectedId(id);
      setTarget(null);
      setPanel('add');
    }
  }, [apply, select]);

  useEffect(() => {
    if (!webOrigin) return;
    function onMessage(event: MessageEvent) {
      if (event.origin !== webOrigin || event.source !== frame.current?.contentWindow || !isCanvasMessage(event.data)) return;
      const message = event.data;
      if (message.type === 'ready') setReady(true);
      else if (message.type === 'select') select(message.id, true);
      else if (message.type === 'action') act(message.action, message.id);
    }
    window.addEventListener('message', onMessage);
    const timer = setTimeout(() => setStalled(true), 12000);
    return () => { window.removeEventListener('message', onMessage); clearTimeout(timer); };
  }, [webOrigin, select, act]);

  useEffect(() => {
    if (!ready || !webOrigin) return;
    const message: BuilderMessage = { source: CANVAS_SOURCE.builder, type: 'render', site, pageKey: builtIn?.key ?? null, blocks: doc, selectedId, reveal: reveal.current };
    frame.current?.contentWindow?.postMessage(message, webOrigin);
    reveal.current = false;
  }, [ready, webOrigin, doc, selectedId, site, builtIn]);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setStageSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // The frame is as wide as the device; when the stage is narrower it is
  // scaled down to fit, so "Desktop" stays a desktop layout beside the panel.
  const frameWidth = DEVICES[device].width;
  const scale = stageSize.width ? Math.min(1, (stageSize.width - (device === 'desktop' ? 0 : 32)) / frameWidth) : 1;
  const frameHeight = stageSize.height ? (stageSize.height - (device === 'desktop' ? 0 : 32)) / scale : 0;

  // ── Editing ───────────────────────────────────────────────────────────────

  function change(patch: Record<string, unknown>, stamp: string) {
    if (!selectedId) return;
    const { layout, ...rest } = patch;
    apply((d) => {
      const next = layout && selected?.type === 'section' ? setLayout(d, selectedId, layout as SectionLayout) : d;
      return Object.keys(rest).length ? patchNode(next, selectedId, rest) : next;
    }, `${selectedId}:${stamp}`);
  }

  function addBlock(block: Block) {
    apply((d) => insertBlock(d, block, selectedId));
    setTarget(null);
    select(block.id);
  }

  function addWidget(widget: Widget) {
    const place = target ?? widgetTargetFor(doc, selectedId);
    apply((d) => (place
      ? insertWidget(d, widget, place)
      : insertBlock(d, { id: newId(), type: 'section', layout: 'one', columns: [[widget]] }, selectedId)));
    setTarget(null);
    select(widget.id);
  }

  const whereWidgetsGo = (() => {
    const place = target ?? widgetTargetFor(doc, selectedId);
    if (!place) return selected ? 'Added in a new section below the selected one.' : 'Added in a new section at the end of the page.';
    const section = nodeOf(doc, place.sectionId) as Block;
    const name = nodeLabel(section, true).text || 'the selected section';
    const column = section.type === 'section' && section.columns.length > 1 ? `, column ${place.column + 1}` : '';
    return place.index === undefined || target ? `Added to “${name}”${column}.` : `Added below the selected widget, in “${name}”${column}.`;
  })();

  // ── Saving ────────────────────────────────────────────────────────────────

  function run<T>(action: () => Promise<ActionResult<T>>, done: (data: T) => void) {
    setError('');
    startTransition(async () => {
      const res = await action();
      if (res.ok) done(res.data);
      else setError(res.error);
    });
  }

  /** Takes the page as the API now has it; `kept` is the document the editor goes on with. */
  function saved(next: AdminPageDetail, kept: PageDocument) {
    setPage(next);
    setSavedDoc(kept);
    setSettings({ title: next.title, site, slug: slugOfPath(next.path), seoTitle: next.seoTitle ?? '', seoDescription: next.seoDescription ?? '', noindex: next.noindex });
    setPublishAt(toLocalInput(next.publishAt));
    setRevisions(null);
    router.refresh();
  }

  const saveDraft = () => run(() => saveDraftAction(page.id, doc, settings), (next) => { saved(next, doc); toast('Draft saved. Visitors still see the published page.', 'success'); });

  function publish() {
    if (slugError) { setPanel('page'); return; }
    // A page already on the site changes at once; one going on for the first time takes the site a few seconds to pick up.
    const wasLive = state === 'live' || !!builtIn;
    run(() => publishPageAction(page.id, doc, settings, scheduleAt), (next) => {
      saved(next, doc);
      toast(
        scheduleAt ? `Scheduled for ${formatShortDateTime(scheduleAt)}`
          : wasLive ? 'Published. The website shows it now.' : 'Published. It will be on the website within a few seconds.',
        'success',
      );
    });
  }

  function preview() {
    // Opened before the link exists, so the browser allows it as this click's window.
    const tab = window.open('', '_blank');
    const open = () => run(() => previewLinkAction(page.id), (url) => { if (tab) tab.location.href = url; });
    if (!dirty) return open();
    // The preview shows what is saved, so save first.
    run(() => saveDraftAction(page.id, doc, settings), (next) => { saved(next, doc); open(); });
  }

  async function switchOff() {
    if (!(await confirm({
      title: builtIn ? `Switch off ${builtIn.name}?` : 'Take this page off the website?',
      message: `${builtIn?.required ? `${builtIn.required} ` : ''}Visitors will get “Page not found” until it is published again. Nothing is deleted.`,
      confirmLabel: builtIn ? 'Switch it off' : 'Take it off',
      danger: true,
    }))) return;
    run(() => setPagesLiveAction([page.id], false), () => { toast('The page is off the website', 'success'); router.refresh(); setPage((p) => ({ ...p, status: 'DRAFT', publishAt: null })); });
  }

  async function discard() {
    if (!(await confirm({ title: 'Discard unpublished changes?', message: 'The builder goes back to what visitors see now. This cannot be undone.', confirmLabel: 'Discard', danger: true }))) return;
    run(() => discardDraftAction(page.id), (next) => {
      const live = next.content ?? original ?? [];
      apply(() => live);
      saved(next, live);
      setSelectedId(null);
      toast('Changes discarded', 'success');
    });
  }

  async function reset() {
    if (!original || !(await confirm({ title: 'Reset to the original design?', message: 'The page goes back to the design built into the website, for visitors too. The current design stays in History.', confirmLabel: 'Reset', danger: true }))) return;
    run(() => resetPageAction(page.id), (next) => {
      apply(() => original);
      saved(next, original);
      setSelectedId(null);
      toast('Back to the original design', 'success');
    });
  }

  async function trash() {
    if (!(await confirm({ title: 'Move this page to the trash?', message: 'It comes off the website. You can restore it from the Trash tab on the Pages screen.', confirmLabel: 'Move to trash', danger: true }))) return;
    run(() => trashPagesAction([page.id]), () => router.push(paths.pages));
  }

  function loadRevisions() {
    run(() => listRevisionsAction(page.id), setRevisions);
  }

  function loadRevision(revision: PageRevision) {
    run(() => loadRevisionAction(page.id, revision.id), (blocks) => {
      apply(() => blocks);
      setSelectedId(null);
      toast('Loaded into the builder. Publish to put it on the website, or undo to go back.', 'info');
    });
  }

  // ── Keyboard, and leaving with unsaved work ───────────────────────────────

  const keys = useRef({ undo, redo, saveDraft, act, selectedId, dirty });
  keys.current = { undo, redo, saveDraft, act, selectedId, dirty };
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const k = keys.current;
      const mod = event.metaKey || event.ctrlKey;
      if (mod && event.key.toLowerCase() === 's') { event.preventDefault(); if (k.dirty) k.saveDraft(); return; }
      if (typing(event.target)) return;
      if (mod && event.key.toLowerCase() === 'z') { event.preventDefault(); if (event.shiftKey) k.redo(); else k.undo(); }
      else if (mod && event.key.toLowerCase() === 'y') { event.preventDefault(); k.redo(); }
      else if (mod && event.key.toLowerCase() === 'd' && k.selectedId) { event.preventDefault(); k.act('duplicate', k.selectedId); }
      else if ((event.key === 'Delete' || event.key === 'Backspace') && k.selectedId) { event.preventDefault(); k.act('delete', k.selectedId); }
      else if (event.key === 'Escape') setSelectedId(null);
    }
    function onLeave(event: BeforeUnloadEvent) {
      if (keys.current.dirty) event.preventDefault();
    }
    window.addEventListener('keydown', onKey);
    window.addEventListener('beforeunload', onLeave);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('beforeunload', onLeave); };
  }, []);

  async function leave(event: React.MouseEvent) {
    if (!dirty) return;
    event.preventDefault();
    if (await confirm({ title: 'Leave without saving?', message: 'Your changes since the last save will be lost.', confirmLabel: 'Leave', danger: true })) router.push(paths.pages);
  }

  // ── Panels ────────────────────────────────────────────────────────────────

  const entry = selected && entryFor(selected, selectedTop);
  const moduleInfo = selected?.type === 'module' ? pageModule((selected as { module: string }).module) : undefined;
  const set = <K extends keyof SettingsInput>(key: K, value: SettingsInput[K]) => setSettings((s) => ({ ...s, [key]: value }));
  const publishLabel = scheduleAt ? 'Schedule' : state === 'live' || state === 'scheduled' ? 'Publish changes' : 'Publish';

  const editPanel = selected ? (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="panel-title">{moduleInfo?.label ?? entry?.label ?? selected.type}</h3>
          <p className="panel-note">{moduleInfo?.description ?? entry?.hint}</p>
        </div>
        <div className="flex shrink-0">
          <button type="button" className="icon-btn" title="Move up" aria-label="Move up" onClick={() => act('up', selected.id)}>↑</button>
          <button type="button" className="icon-btn" title="Move down" aria-label="Move down" onClick={() => act('down', selected.id)}>↓</button>
          <button type="button" className="icon-btn" title="Duplicate (Ctrl+D)" aria-label="Duplicate" onClick={() => act('duplicate', selected.id)}>⧉</button>
          <button type="button" className="icon-btn icon-btn-danger" title="Delete (Del)" aria-label="Delete" onClick={() => act('delete', selected.id)}>×</button>
        </div>
      </div>
      {moduleInfo && (
        <Alert>This part of the page is built in code, so its words are changed by a developer. You can move it, hide it on some screens, or delete it and build your own in its place.</Alert>
      )}
      {!entry && <Alert tone="warning">This console does not know the “{selected.type}” element. It is kept as it is.</Alert>}
      {entry && entry.fields.length > 0 && <Fields key={selected.id} fields={entry.fields} values={selected as unknown as Record<string, unknown>} onChange={change} />}
      <details className="panel-more" open={!entry || entry.fields.length === 0}>
        <summary>Layout &amp; visibility</summary>
        <div className="pt-4">
          <Fields key={`${selected.id}:more`} fields={selectedTop ? BLOCK_ADVANCED : WIDGET_ADVANCED} values={selected as unknown as Record<string, unknown>} onChange={change} />
        </div>
      </details>
    </div>
  ) : (
    <p className="empty-note">Click anything on the page to edit it, or pick it in Layers.</p>
  );

  const pagePanel = (
    <div className="space-y-6">
      <section className="space-y-4">
        <h3 className="panel-title">This page</h3>
        {builtIn ? (
          <dl className="space-y-3 text-sm">
            <div><dt className="text-muted">Name</dt><dd className="font-medium">{builtIn.name}</dd></div>
            <div><dt className="text-muted">Address</dt><dd className="font-mono">{builtIn.path}</dd></div>
            <div><dt className="text-muted">Kind</dt><dd>Built into the website ({siteLabel(site)}). Its address is fixed; it can be switched off but not deleted.</dd></div>
          </dl>
        ) : (
          <>
            <Field label="Title" value={settings.title ?? ''} maxLength={120} onChange={(e) => set('title', e.target.value)} help="The page’s name here and, unless you set another below, in the browser tab." />
            <Field
              label="Address" controlClassName="font-mono" value={settings.slug ?? ''} error={slugError}
              onChange={(e) => set('slug', e.target.value.toLowerCase().replace(/[^a-z0-9/-]/g, '-'))}
              onBlur={() => set('slug', slugify(settings.slug ?? ''))}
              help={<>{siteLabel(site)}: <code>{sitePrefix(site)}/{settings.slug}</code>{state === 'live' && ' Changing it breaks links to the old address.'}</>}
            />
          </>
        )}
      </section>

      <section className="space-y-4">
        <h3 className="panel-title">Search engines</h3>
        <div className="snippet" aria-label="How the page may look in search results">
          <span className="snippet-url">{webUrl.replace(/^https?:\/\//, '') || 'worlddirectlink.com'}{page.path}</span>
          <span className="snippet-title">{settings.seoTitle || builtIn?.title || settings.title || page.title}</span>
          <span className="snippet-text">{settings.seoDescription || builtIn?.description || 'Add a description so search results say what the page is about.'}</span>
        </div>
        <Field
          label="Title in search results and the browser tab" value={settings.seoTitle} maxLength={SEO_TITLE_MAX} placeholder={builtIn?.title ?? settings.title}
          onChange={(e) => set('seoTitle', e.target.value)} help={`${settings.seoTitle.length}/${SEO_TITLE_MAX}. Empty uses the page’s own title.`}
        />
        <Field
          as="textarea" rows={4} label="Description in search results" value={settings.seoDescription} maxLength={SEO_DESCRIPTION_MAX}
          placeholder={builtIn?.description} onChange={(e) => set('seoDescription', e.target.value)} help={`${settings.seoDescription.length}/${SEO_DESCRIPTION_MAX}`}
        />
        <Checkbox label="Ask search engines not to list this page" checked={settings.noindex} onChange={(e) => set('noindex', e.target.checked)} />
        <p className="panel-note">The address and these search settings take effect as soon as you save, even while the design is still a draft.</p>
      </section>

      <section className="space-y-4">
        <h3 className="panel-title">Publishing</h3>
        <p className="text-sm">
          <Badge tone={STATE[state].tone}>{STATE[state].label}</Badge>
          {state === 'scheduled' && page.publishAt && <span className="ml-2">goes live {formatShortDateTime(page.publishAt)}</span>}
          {builtIn?.alwaysOn && <span className="ml-2 text-muted">This is a site’s home page: always on.</span>}
        </p>
        {!builtIn && (
          <Field
            type="datetime-local" label="Go live at" value={publishAt} min={toLocalInput(new Date().toISOString())}
            onChange={(e) => setPublishAt(e.target.value)} help="Leave empty to go live the moment you publish. A time in the future schedules it."
          />
        )}
        <div className="flex flex-col gap-2">
          {(state === 'live' || state === 'scheduled') && !builtIn?.alwaysOn && (
            <Button variant="secondary" destructive onClick={switchOff} disabled={busy}>{builtIn ? 'Switch this page off' : 'Take off the website'}</Button>
          )}
          {page.hasDraft && (page.hasContent || builtIn) && <Button variant="secondary" onClick={discard} disabled={busy}>Discard unpublished changes</Button>}
          {original && (page.hasContent || page.hasDraft || !asShipped) && <Button variant="secondary" destructive onClick={reset} disabled={busy}>Reset to the original design</Button>}
          {!builtIn && <Button variant="secondary" destructive onClick={trash} disabled={busy}>Move to trash</Button>}
        </div>
      </section>
    </div>
  );

  const historyPanel = (
    <div className="space-y-4">
      <h3 className="panel-title">History</h3>
      <p className="panel-note">Each save and each publish is kept (the last 30). Loading one puts it in the builder; nothing changes on the website until you publish.</p>
      {revisions === null ? (
        <p className="empty-note">Loading…</p>
      ) : revisions.length === 0 ? (
        <p className="empty-note">No earlier versions yet.</p>
      ) : (
        <ul className="divide-y rounded border">
          {revisions.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 px-3 py-2">
              <span className="min-w-0">
                <span className="block font-medium">{REVISION_KIND[r.kind] ?? r.kind}</span>
                <span className="block truncate text-sm text-muted">{formatShortDateTime(r.createdAt)}{r.authorName && ` · ${r.authorName}`}</span>
              </span>
              <Button variant="secondary" size="sm" disabled={busy} onClick={() => loadRevision(r)}>Load</Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  return (
    <div className="builder">
      <datalist id={LINKS_LIST_ID}>
        {links.map((l) => <option key={l.path} value={l.path}>{l.label}</option>)}
      </datalist>

      <header className="builder-top">
        <Link href={paths.pages} className="btn btn-quiet btn-sm" onClick={leave}>← Pages</Link>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{builtIn?.name ?? (settings.title || page.title)}</p>
          <p className="flex items-center gap-2 truncate text-sm text-muted">
            <Badge tone={STATE[state].tone}>{STATE[state].label}</Badge>
            <span className="truncate font-mono">{page.path}</span>
            <span className="hidden md:inline">{dirty ? '· Unsaved changes' : page.hasDraft ? '· Saved changes not published' : ''}</span>
          </p>
        </div>

        <div className="seg" role="group" aria-label="Preview size">
          {(Object.keys(DEVICES) as Device[]).map((d) => (
            <button key={d} type="button" className="seg-btn" aria-pressed={device === d} title={DEVICES[d].label} aria-label={DEVICES[d].label} onClick={() => setDevice(d)}>
              <ToolIcon path={DEVICES[d].icon} />
            </button>
          ))}
        </div>
        <div className="flex">
          <button type="button" className="icon-btn" title="Undo (Ctrl+Z)" aria-label="Undo" disabled={!canUndo} onClick={undo}><ToolIcon path="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" /></button>
          <button type="button" className="icon-btn" title="Redo (Ctrl+Shift+Z)" aria-label="Redo" disabled={!canRedo} onClick={redo}><ToolIcon path="M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3" /></button>
        </div>

        <Button variant="secondary" size="sm" onClick={preview} disabled={busy || !webUrl}>Preview</Button>
        <Button variant="secondary" size="sm" onClick={saveDraft} disabled={busy || !dirty || !!slugError}>Save draft</Button>
        <Button size="sm" onClick={publish} disabled={busy || !canPublish}>{busy ? 'Working…' : publishLabel}</Button>
        <RowMenu
          label="More page actions"
          items={[
            ...(state === 'live' && webUrl ? [{ label: 'View on the website ↗', onClick: () => { window.open(`${webUrl.replace(/\/+$/, '')}${page.path}`, '_blank', 'noopener'); } }] : []),
            { label: 'Page settings', onClick: () => setPanel('page') },
            { label: 'History', onClick: () => { setPanel('history'); loadRevisions(); } },
          ]}
        />
      </header>

      <aside className="builder-side" aria-label="Builder panel">
        <Tabs
          label="Builder panel" className="tabs-fill border-b px-1" value={panel}
          onChange={(p) => { setPanel(p); if (p !== 'add') setTarget(null); if (p === 'history' && revisions === null) loadRevisions(); }}
          items={[{ id: 'add', label: 'Add' }, { id: 'edit', label: 'Edit' }, { id: 'layers', label: 'Layers' }, { id: 'page', label: 'Page' }, { id: 'history', label: 'History' }]}
        />
        <div className="builder-scroll">
          <Alert tone="danger" className="mb-4">{error}</Alert>
          {panel === 'add' && <Palette modules={modulesFor(builtIn?.key ?? null)} where={whereWidgetsGo} onAddBlock={addBlock} onAddWidget={addWidget} />}
          {panel === 'edit' && editPanel}
          {panel === 'layers' && (
            <Layers
              doc={doc} selectedId={selectedId} onSelect={(id) => select(id)}
              onMoveBlock={(id, index) => apply((d) => moveBlockTo(d, id, index))}
              onMoveWidget={(id, place) => apply((d) => moveWidgetTo(d, id, place))}
              onAddTo={(place) => { setTarget(place); setSelectedId(place.sectionId); setPanel('add'); }}
            />
          )}
          {panel === 'page' && pagePanel}
          {panel === 'history' && historyPanel}
        </div>
      </aside>

      <main className={cx('builder-stage', device !== 'desktop' && 'builder-stage-device')} ref={stage}>
        {canvasSrc ? (
          <>
            <iframe
              ref={frame} src={canvasSrc} title="Live preview of the page" className="builder-frame"
              style={{ width: frameWidth, height: frameHeight || '100%', transform: scale < 1 ? `scale(${scale})` : undefined }}
            />
            {!ready && (
              <div className="builder-wait" role="status">
                {stalled ? (
                  <Alert tone="warning">
                    The live preview did not load. The website must be running, and built with <code>ADMIN_URL</code> set to this console’s address
                    (see deploy/DEPLOYMENT.md). You can still edit with the panel and use Preview.
                  </Alert>
                ) : 'Loading the live preview…'}
              </div>
            )}
          </>
        ) : (
          <div className="builder-wait">
            <Alert tone="warning">The website’s address is not configured (<code>NEXT_PUBLIC_WEB_URL</code>), so there is no live preview. You can still edit with the panel.</Alert>
          </div>
        )}
      </main>
    </div>
  );
}
