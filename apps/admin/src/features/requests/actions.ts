'use server';

import { runAction, runActionWithResult } from '@/lib/action';
import * as api from './api';
import { paths } from '@/lib/routes';

const PATHS = [paths.requests];

export async function loadOfficeRequestAction(id: string) {
  return runActionWithResult(() => api.apiGetOfficeRequest(id));
}

export async function updateOfficeRequestAction(id: string, data: { status?: string; assignee?: string }) {
  return runAction(() => api.apiUpdateOfficeRequest(id, data), PATHS);
}

// No revalidation: the open thread reloads itself after a message is sent.
export async function officeRequestMessageAction(id: string, body: string) {
  return runAction(() => api.apiOfficeRequestMessage(id, body));
}
