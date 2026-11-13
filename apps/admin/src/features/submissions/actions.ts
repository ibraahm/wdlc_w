'use server';

import { fail, runAction, runBulkAction } from '@/lib/action';
import * as api from './api';
import { paths } from '@/lib/routes';

const PATHS = [paths.submissions];

export async function setSubmissionStatusAction(id: string, status: string, assignee?: string) {
  return runAction(() => api.apiSetSubmissionStatus(id, status, assignee), PATHS);
}

export async function addSubmissionNoteAction(id: string, body: string) {
  if (!body.trim()) return fail('Note cannot be empty');
  return runAction(() => api.apiAddSubmissionNote(id, body.trim()), PATHS);
}

export async function replySubmissionAction(id: string, subject: string, body: string) {
  if (!subject.trim() || !body.trim()) return fail('Subject and message are required');
  return runAction(() => api.apiReplySubmission(id, subject.trim(), body.trim()), PATHS);
}

export async function archiveSubmissionAction(id: string) {
  return runAction(() => api.apiArchiveSubmission(id), PATHS);
}

export async function unarchiveSubmissionAction(id: string) {
  return runAction(() => api.apiUnarchiveSubmission(id), PATHS);
}

export async function deleteSubmissionAction(id: string) {
  return runAction(() => api.apiDeleteSubmission(id), PATHS);
}

export async function bulkArchiveSubmissionsAction(ids: string[]) {
  return runBulkAction(ids, api.apiArchiveSubmission, PATHS);
}

export async function bulkUnarchiveSubmissionsAction(ids: string[]) {
  return runBulkAction(ids, api.apiUnarchiveSubmission, PATHS);
}

export async function bulkDeleteSubmissionsAction(ids: string[]) {
  return runBulkAction(ids, api.apiDeleteSubmission, PATHS);
}
