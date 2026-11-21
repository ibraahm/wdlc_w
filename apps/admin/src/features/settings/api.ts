import { PUBLIC_SETTINGS_PATH } from '@wdlc/shared/public-site/settings';
import { API_URL } from '@/lib/env';
import { backend, handleResponse } from '@/lib/backend';
import type { Setting, SystemStatus } from './types';

export const apiGetSettings = () => backend.get<Setting[]>('/cms/settings');
// The unauthenticated subset the public site reads. Short timeout: it feeds a
// banner on every admin page and must not hold the page up.
export async function apiGetPublicSettings(): Promise<Setting[]> {
  const res = await fetch(`${API_URL}${PUBLIC_SETTINGS_PATH}`, { cache: 'no-store', signal: AbortSignal.timeout(1500) });
  return handleResponse<Setting[]>(res);
}

export const apiSetSetting = (key: string, value: unknown) => backend.put<void>(`/cms/settings/${key}`, { value });

/** Read-only config/health for Administrators; the backend never includes secret values. */
export const apiGetSystemStatus = () => backend.get<SystemStatus>('/admin/system/status');
