import { backend } from '@/lib/backend';
import type { Setting, SystemStatus } from './types';

export const apiGetSettings = () => backend.get<Setting[]>('/cms/settings');
export const apiSetSetting = (key: string, value: unknown) => backend.put<void>(`/cms/settings/${key}`, { value });

/** Read-only config/health for Administrators; the backend never includes secret values. */
export const apiGetSystemStatus = () => backend.get<SystemStatus>('/admin/system/status');
