import { backend, query } from '@/lib/backend';
import type { SubmissionMessage, SubmissionRow } from './types';

const BASE = '/cms/forms';

/** All submissions across every form in one request (newest first, capped by the backend). */
export const apiListAllSubmissions = (archived = false) =>
  backend.get<SubmissionRow[]>(`${BASE}/all-submissions${query({ archived })}`);

export const apiSetSubmissionStatus = (id: string, status: string, assignee?: string) =>
  backend.patch<void>(`${BASE}/submissions/${id}/status`, { status, assignee });

export const apiAddSubmissionNote = (id: string, body: string) =>
  backend.post<SubmissionMessage>(`${BASE}/submissions/${id}/note`, { body });

export const apiReplySubmission = (id: string, subject: string, body: string) =>
  backend.post<SubmissionMessage>(`${BASE}/submissions/${id}/reply`, { subject, body });

export const apiArchiveSubmission = (id: string) => backend.patch<void>(`${BASE}/submissions/${id}/archive`);
export const apiUnarchiveSubmission = (id: string) => backend.patch<void>(`${BASE}/submissions/${id}/unarchive`);
export const apiDeleteSubmission = (id: string) => backend.del(`${BASE}/submissions/${id}`);
