import type { AdminPage, AdminPageDetail, PageRevision } from '@wdlc/shared/pages/api';
import type { PageDocument } from '@wdlc/shared/pages/blocks';
import { backend } from '@/lib/backend';

export type PageSettings = { title?: string; path?: string; seoTitle?: string; seoDescription?: string; noindex?: boolean };

const base = '/cms/pages';

export const apiListPages = () => backend.get<AdminPage[]>(`${base}/admin/all`);
export const apiGetPage = (id: string) => backend.get<AdminPageDetail>(`${base}/admin/${id}`);
export const apiCreatePage = (data: { title: string; path: string; blocks?: PageDocument; seoTitle?: string; seoDescription?: string }) =>
  backend.post<AdminPageDetail>(base, data);
/** The row for a page built into the website, created on its first change in the console. */
export const apiEnsureBuiltIn = (data: { key: string; path: string; title: string }) => backend.post<AdminPageDetail>(`${base}/built-in`, data);
export const apiUpdatePage = (id: string, data: PageSettings & { blocks?: PageDocument }) => backend.patch<AdminPageDetail>(`${base}/${id}`, data);
export const apiPublishPage = (id: string, data: { blocks?: PageDocument; publishAt?: string | null } = {}) =>
  backend.post<AdminPageDetail>(`${base}/${id}/publish`, data);
export const apiUnpublishPage = (id: string) => backend.post<AdminPageDetail>(`${base}/${id}/unpublish`);
export const apiDiscardDraft = (id: string) => backend.post<AdminPageDetail>(`${base}/${id}/discard-draft`);
export const apiTrashPage = (id: string) => backend.post<AdminPageDetail>(`${base}/${id}/trash`);
export const apiRestorePage = (id: string) => backend.post<AdminPageDetail>(`${base}/${id}/restore`);
export const apiResetPage = (id: string) => backend.post<AdminPageDetail>(`${base}/${id}/reset`);
export const apiDeletePage = (id: string) => backend.del(`${base}/${id}`);
export const apiListRevisions = (id: string) => backend.get<PageRevision[]>(`${base}/${id}/revisions`);
export const apiGetRevision = (id: string, revisionId: string) =>
  backend.get<PageRevision & { blocks: PageDocument }>(`${base}/${id}/revisions/${revisionId}`);
export const apiPreviewToken = (id: string) => backend.post<{ token: string; expiresAt: string }>(`${base}/${id}/preview-token`);
