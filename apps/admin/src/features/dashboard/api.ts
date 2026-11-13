import { backend } from '@/lib/backend';
import type { DashboardSummary, SearchResult } from './types';

export const apiDashboardSummary = () => backend.get<DashboardSummary>('/admin/dashboard/summary');

export const apiAdminSearch = (q: string) =>
  backend.get<{ query: string; results: SearchResult[] }>(`/admin/search?q=${encodeURIComponent(q)}`);
