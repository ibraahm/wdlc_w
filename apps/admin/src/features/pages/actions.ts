'use server';

import { CACHE_TAGS } from '@wdlc/shared/public-site/revalidation';
import type { AdminPageDetail, PageRevision } from '@wdlc/shared/pages/api';
import type { PageDocument } from '@wdlc/shared/pages/blocks';
import { builtInPage } from '@wdlc/shared/pages/built-in';
import { previewUrl } from '@wdlc/shared/pages/canvas';
import { defaultDocument } from '@wdlc/shared/pages/defaults';
import { pagePath, slugOfPath, slugProblem, type SiteId } from '@wdlc/shared/pages/paths';
import { fail, runActionWithResult, runBulkAction, type ActionResult } from '@/lib/action';
import { PUBLIC_WEB_URL } from '@/lib/public-env';
import { revalidatePublicSite } from '@/lib/public-site';
import { paths } from '@/lib/routes';
import * as api from './api';
import { sameDocument, withFreshIds } from './document';
import { builtInRowKey, copySlug, pageRows, takenPaths } from './rows';
import { pageTemplate } from './templates';

const PATHS = [paths.pages];

/** Runs a change, then tells the website to drop what it has cached about pages. */
function change<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  return runActionWithResult(async () => {
    const result = await fn();
    await revalidatePublicSite(CACHE_TAGS.pages);
    return result;
  }, PATHS);
}

/** A row on the Pages screen: an API id, or `builtin:<key>` for a built-in page nobody has changed yet. */
async function rowId(rowKey: string): Promise<string> {
  const key = rowKey.startsWith(builtInRowKey('')) ? rowKey.slice(builtInRowKey('').length) : null;
  if (!key) return rowKey;
  const page = builtInPage(key);
  if (!page) throw new Error('That page is not part of the website');
  return (await api.apiEnsureBuiltIn({ key: page.key, path: page.path, title: page.name })).id;
}

async function freeAddress(site: SiteId, slug: string): Promise<string> {
  const problem = slugProblem(site, slug, takenPaths(pageRows(await api.apiListPages())));
  if (problem) throw new Error(problem);
  return pagePath(site, slug);
}

export async function createPageAction(input: { title: string; site: SiteId; slug: string; templateId: string }) {
  const title = input.title.trim();
  if (!title) return fail('Give the page a title.');
  return change(async () => {
    const path = await freeAddress(input.site, input.slug);
    return (await api.apiCreatePage({ title, path, blocks: pageTemplate(input.templateId).build(title) })).id;
  });
}

/** Opens a page for the builder, making the API row for a built-in page on its first visit. Changes nothing on the site. */
export async function openPageAction(rowKey: string) {
  return runActionWithResult(() => rowId(rowKey));
}

export async function duplicatePageAction(rowKey: string) {
  return change(async () => {
    const rows = pageRows(await api.apiListPages());
    const source = rows.find((r) => r.rowKey === rowKey);
    if (!source) throw new Error('That page no longer exists');
    const detail = source.id ? await api.apiGetPage(source.id) : null;
    const blocks = detail?.draft ?? detail?.content ?? (source.builtIn ? defaultDocument(source.builtIn.key) : []);
    const taken = new Set(takenPaths(rows));
    const slug = copySlug(slugOfPath(source.path) || 'home', (s) => taken.has(pagePath(source.site, s)));
    const copy = await api.apiCreatePage({
      title: `${source.name} (copy)`.slice(0, 120),
      path: pagePath(source.site, slug),
      // A built-in page's own coded parts cannot be used on another page; the site leaves them out.
      blocks: withFreshIds(blocks),
    });
    return copy.id;
  });
}

export type SettingsInput = { title?: string; site?: SiteId; slug?: string; seoTitle: string; seoDescription: string; noindex: boolean };

async function settingsFor(id: string, input: SettingsInput): Promise<api.PageSettings> {
  const page = await api.apiGetPage(id);
  const settings: api.PageSettings = { seoTitle: input.seoTitle.trim(), seoDescription: input.seoDescription.trim(), noindex: input.noindex };
  if (page.builtInKey) return settings;
  if (input.title !== undefined) {
    if (!input.title.trim()) throw new Error('Give the page a title.');
    settings.title = input.title.trim();
  }
  if (input.site && input.slug !== undefined) {
    const path = pagePath(input.site, input.slug);
    if (path !== page.path) settings.path = await freeAddress(input.site, input.slug);
  }
  return settings;
}

/** Title, address and search settings. These apply at once: they are not part of a draft. */
export async function savePageSettingsAction(rowKey: string, input: SettingsInput) {
  return change(async () => {
    const id = await rowId(rowKey);
    await api.apiUpdatePage(id, await settingsFor(id, input));
    return id;
  });
}

export async function saveDraftAction(id: string, blocks: PageDocument, settings: SettingsInput): Promise<ActionResult<AdminPageDetail>> {
  return change(async () => api.apiUpdatePage(id, { ...(await settingsFor(id, settings)), blocks }));
}

/**
 * Publishes what is in the builder. A built-in page whose document is still
 * its coded design is not given a copy of it: it goes on following the code.
 */
export async function publishPageAction(
  id: string,
  blocks: PageDocument,
  settings: SettingsInput,
  publishAt: string | null,
): Promise<ActionResult<AdminPageDetail>> {
  return change(async () => {
    const page = await api.apiUpdatePage(id, await settingsFor(id, settings));
    const asShipped = !!page.builtInKey && sameDocument(blocks, defaultDocument(page.builtInKey));
    if (asShipped && (page.hasContent || page.hasDraft)) await api.apiResetPage(id);
    return api.apiPublishPage(id, asShipped ? {} : { blocks, publishAt });
  });
}

/** Switches pages on (publishes) or off (unpublishes). One failure does not stop the rest. */
export async function setPagesLiveAction(rowKeys: string[], live: boolean) {
  const result = await runBulkAction(rowKeys, async (rowKey) => {
    const id = await rowId(rowKey);
    return live ? api.apiPublishPage(id) : api.apiUnpublishPage(id);
  }, PATHS);
  await revalidatePublicSite(CACHE_TAGS.pages);
  return result;
}

export async function trashPagesAction(ids: string[]) {
  const result = await runBulkAction(ids, api.apiTrashPage, PATHS);
  await revalidatePublicSite(CACHE_TAGS.pages);
  return result;
}

export async function restorePagesAction(ids: string[]) {
  return runBulkAction(ids, api.apiRestorePage, PATHS);
}

export async function deletePagesAction(ids: string[]) {
  return runBulkAction(ids, api.apiDeletePage, PATHS);
}

export async function resetPageAction(id: string): Promise<ActionResult<AdminPageDetail>> {
  return change(() => api.apiResetPage(id));
}

export async function discardDraftAction(id: string): Promise<ActionResult<AdminPageDetail>> {
  return runActionWithResult(() => api.apiDiscardDraft(id), PATHS);
}

export async function listRevisionsAction(id: string): Promise<ActionResult<PageRevision[]>> {
  return runActionWithResult(() => api.apiListRevisions(id));
}

export async function loadRevisionAction(id: string, revisionId: string): Promise<ActionResult<PageDocument>> {
  return runActionWithResult(async () => (await api.apiGetRevision(id, revisionId)).blocks);
}

/** A link that shows the page as last saved, for an hour, to whoever has it. */
export async function previewLinkAction(rowKey: string): Promise<ActionResult<string>> {
  if (!PUBLIC_WEB_URL) return fail('The website’s address is not configured (NEXT_PUBLIC_WEB_URL), so a preview cannot be opened.');
  return runActionWithResult(async () => previewUrl(PUBLIC_WEB_URL, (await api.apiPreviewToken(await rowId(rowKey))).token));
}
