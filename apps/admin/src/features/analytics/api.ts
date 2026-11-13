import { backend } from '@/lib/backend';
import type { AnalyticsSummary } from './types';

export const apiGetAnalyticsSummary = (days = 30) =>
  backend.get<AnalyticsSummary>(`/admin/analytics/summary?days=${days}`);
