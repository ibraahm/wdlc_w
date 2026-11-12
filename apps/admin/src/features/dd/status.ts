// Labels and badge colours for a due-diligence file's stage, risk rating and
// document status, shared by every screen that shows them.

export const DD_STAGES = ['APPLICATION', 'UNDER_REVIEW', 'DD_IN_PROGRESS', 'ACTIVE', 'SUSPENDED', 'TERMINATED', 'REJECTED'] as const;

const STAGE: Record<string, { label: string; badge: string }> = {
  APPLICATION: { label: 'Application', badge: 'bg-blue-50 text-blue-700 border-blue-200' },
  UNDER_REVIEW: { label: 'Under Review', badge: 'bg-blue-100 text-blue-800 border-blue-200' },
  DD_IN_PROGRESS: { label: 'DD In Progress', badge: 'bg-purple-100 text-purple-800 border-purple-200' },
  ACTIVE: { label: 'Active', badge: 'bg-green-100 text-green-800 border-green-200' },
  SUSPENDED: { label: 'Suspended', badge: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  TERMINATED: { label: 'Terminated', badge: 'bg-red-100 text-red-700 border-red-200' },
  REJECTED: { label: 'Rejected', badge: 'bg-red-100 text-red-700 border-red-200' },
};

const NEUTRAL_BADGE = 'bg-gray-100 text-gray-600 border-gray-200';

export const stageLabel = (stage: string) => STAGE[stage]?.label ?? stage;
/** Background, text and border colour classes; the caller adds `border` when it wants the outline. */
export const stageBadge = (stage: string) => STAGE[stage]?.badge ?? NEUTRAL_BADGE;

const RISK_BADGE: Record<string, string> = {
  LOW: 'bg-green-100 text-green-800 border-green-200',
  MEDIUM: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  HIGH: 'bg-red-100 text-red-700 border-red-200',
};

export const riskBadge = (rating: string | null) => (rating && RISK_BADGE[rating]) || NEUTRAL_BADGE;

export const DOC_STATUS: Record<string, { label: string; dot: string; pill: string; accent: string; text: string }> = {
  OK: { label: 'Complete', dot: 'bg-green-500', pill: 'bg-green-50 text-green-700 border-green-200', accent: 'border-l-green-400', text: 'text-green-700' },
  EXPIRING: { label: 'Due soon', dot: 'bg-amber-500', pill: 'bg-amber-50 text-amber-700 border-amber-200', accent: 'border-l-amber-400', text: 'text-amber-700' },
  EXPIRED: { label: 'Overdue', dot: 'bg-red-500', pill: 'bg-red-50 text-red-700 border-red-200', accent: 'border-l-red-500', text: 'text-red-700' },
  MISSING: { label: 'Missing', dot: 'bg-gray-300', pill: 'bg-gray-50 text-gray-500 border-gray-200', accent: 'border-l-gray-200', text: 'text-red-700' },
  NA: { label: 'N/A', dot: 'bg-gray-200', pill: 'bg-gray-50 text-gray-400 border-gray-200', accent: 'border-l-transparent', text: 'text-gray-400' },
};
