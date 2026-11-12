export type BranchUser = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
  role: string; // PRINCIPAL | TELLER
  status: string;
  active: boolean;
  lastLoginAt?: string | null;
};

export type AgentBranch = {
  id: string;
  branchCode: string;
  agentName: string;
  stage: string;
  riskRating: string | null;
  nextReviewDueAt: string | null;
  lastReviewedAt: string | null;
  reviewDue: boolean;
  compliant: boolean;
  summary: Record<string, number>;
  application?: { firstName: string; lastName: string; email: string; businessCity?: string | null; businessState?: string | null } | null;
  users: BranchUser[];
};

export type RegionalOffice = {
  id: string;
  code: string;
  name: string;
  states: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  active: boolean;
  agentCount?: number;
  createdAt?: string;
};

export type RegionalOfficeInput = {
  code?: string;
  name?: string;
  states?: string;
  contactEmail?: string;
  contactPhone?: string;
  active?: boolean;
};
