import { backend } from '@/lib/backend';
import type { DashboardSummary } from './types';

export const apiDashboardSummary = () => backend.get<DashboardSummary>('/admin/dashboard/summary');
