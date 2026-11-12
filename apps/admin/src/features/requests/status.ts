import type { OfficeRequest } from './types';

export const REQUEST_STATUSES = ['OPEN', 'IN_REVIEW', 'NEEDS_INFO', 'APPROVED', 'REJECTED', 'CLOSED'] as const;

export const REQUEST_STATUS_TONE: Record<string, string> = {
  OPEN: 'bg-amber-100 text-amber-700',
  IN_REVIEW: 'bg-blue-100 text-blue-700',
  NEEDS_INFO: 'bg-orange-100 text-orange-700',
  APPROVED: 'bg-green-100 text-green-700',
  REJECTED: 'bg-red-100 text-red-700',
  CLOSED: 'bg-gray-200 text-gray-600',
};

export const isOpenRequest = (r: OfficeRequest) => !['APPROVED', 'REJECTED', 'CLOSED'].includes(r.status);
