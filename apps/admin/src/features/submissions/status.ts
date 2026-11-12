import type { WebsiteSubmission } from './types';

export const SUBMISSION_STATUSES = ['NEW', 'IN_PROGRESS', 'RESPONDED', 'CLOSED'] as const;

export const SUBMISSION_STATUS: Record<string, { label: string; dot: string }> = {
  NEW: { label: 'New', dot: 'bg-blue-500' },
  IN_PROGRESS: { label: 'In progress', dot: 'bg-amber-500' },
  RESPONDED: { label: 'Responded', dot: 'bg-green-600' },
  CLOSED: { label: 'Closed', dot: 'bg-gray-400' },
};

/** Still waiting on the team (not yet answered or closed). */
export const isOpenSubmission = (s: WebsiteSubmission) => !['RESPONDED', 'CLOSED'].includes(s.status || 'NEW');
