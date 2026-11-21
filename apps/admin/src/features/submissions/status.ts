import { Tone } from '@/components/ui/Status';
import type { WebsiteSubmission } from './types';

export const SUBMISSION_STATUSES = ['NEW', 'IN_PROGRESS', 'RESPONDED', 'CLOSED'] as const;

export const SUBMISSION_STATUS: Record<string, { label: string; tone: Tone }> = {
  NEW: { label: 'New', tone: 'info' },
  IN_PROGRESS: { label: 'In progress', tone: 'warning' },
  RESPONDED: { label: 'Responded', tone: 'success' },
  CLOSED: { label: 'Closed', tone: 'neutral' },
};

/** Still waiting on the team (not yet answered or closed). */
export const isOpenSubmission = (s: WebsiteSubmission) => !['RESPONDED', 'CLOSED'].includes(s.status || 'NEW');
