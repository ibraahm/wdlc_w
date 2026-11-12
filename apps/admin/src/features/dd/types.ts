import type { AgentApplication } from '@/features/applications/types';

export interface DDDocument {
  id: string;
  code: string;
  section: 'DOCUMENTATION' | 'COMPLIANCE' | 'ONGOING';
  label: string;
  present: boolean;
  // The stored date. Its meaning depends on dateBasis: an expiry, a received
  // date, or unused (NONE). Kept as `expiry` for backward compatibility.
  expiry: string | null;
  dateBasis?: 'EXPIRY' | 'RECEIVED' | 'NONE';
  recheckMonths?: number | null;
  dueDate?: string | null; // computed: expiry, or received + recheck cadence
  status: 'OK' | 'EXPIRING' | 'EXPIRED' | 'MISSING' | 'NA';
  // Operating-critical document (license, ID, agreement, sanctions/AML/BSA):
  // a lapse is escalated above administrative items.
  critical?: boolean;
  notes: string | null;
  dropboxUrl: string | null;
}

export type DDSignatureDoc = {
  id: string;
  label: string;
  status: 'PENDING' | 'SENT' | 'SIGNED' | 'DECLINED';
  method: string | null;
  sentAt: string | null;
  signedAt: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};

export interface DDFile {
  id: string;
  applicationId: string | null;
  application?: AgentApplication | null;
  agentName: string;
  branchCode?: string | null;
  entityType: 'BUSINESS' | 'INDIVIDUAL';
  states: string | null;
  regionalOffice: string | null;
  stage: string;
  riskRating: 'LOW' | 'MEDIUM' | 'HIGH' | null;
  onboardedAt: string | null;
  lastReviewedAt: string | null;
  reviewedBy: string | null;
  nextReviewDueAt: string | null;
  createdAt: string;
  updatedAt: string;
  documents?: DDDocument[];
  criticalIssues?: { code: string; label: string; status: 'OK' | 'EXPIRING' | 'EXPIRED' | 'MISSING' | 'NA' }[];
  signatures?: DDSignatureDoc[];
  lifecycle?: { allowedStages: string[]; blockers: string[]; readyForActivation: boolean };
  summary?: Record<string, number>;
  compliant?: boolean;
}

export interface DDDashboard {
  expiring: number;
  expired: number;
  missing: number;
  reviewsDue: number;
}

export interface CreateDDFileInput {
  agentName: string;
  entityType?: string;
  states?: string;
  regionalOffice?: string;
  applicationId?: string;
}

export type RiskFactor = { key: string; label: string; rating: number };

export type RiskAssessment = {
  id: string; ddFileId: string; factors: RiskFactor[]; score: number; rating: string;
  notes: string | null; assessedBy: string | null; createdAt: string;
};

export type AgentProfile = {
  ddFile: {
    id: string; agentName: string; branchCode: string | null; entityType: string;
    states: string | null; regionalOffice: string | null; stage: string; riskRating: string | null;
    onboardedAt: string | null; lastReviewedAt: string | null; reviewedBy: string | null; nextReviewDueAt: string | null;
    documents: { code: string; section: string; label: string; present: boolean; status: string; expiry: string | null; notes: string | null; dropboxUrl: string | null }[];
    documentSummary: Record<string, number>;
    compliant: boolean;
  };
  application: AgentApplication | null;
  users: { id: string; firstName: string; lastName: string; email: string; phone: string | null; role: string; status: string; active: boolean; emailVerified: boolean; lastLoginAt: string | null; createdAt: string }[];
  training: { id: string; courseTitle: string; category: string; score: number; passed: boolean; passingScore: number; attempt: number; completedAt: string; agentId: string }[];
  timeline: { id: string; action: string; createdAt: string; actor: string | null }[];
};
