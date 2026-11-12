import { backend } from '@/lib/backend';
import type {
  AgentProfile,
  CreateDDFileInput,
  DDDashboard,
  DDDocument,
  DDFile,
  DDSignatureDoc,
  RiskAssessment,
  RiskFactor,
} from './types';

const BASE = '/admin/agent-dd';

export const apiListDDFiles = () => backend.get<DDFile[]>(BASE);
export const apiDDDashboard = () => backend.get<DDDashboard>(`${BASE}/dashboard`);
export const apiGetDDFile = (id: string) => backend.get<DDFile>(`${BASE}/${id}`);
export const apiCreateDDFile = (data: CreateDDFileInput) => backend.post<DDFile>(BASE, data);

export type DDDocumentUpdate = Partial<Pick<DDDocument, 'present' | 'expiry' | 'notes' | 'dropboxUrl'>>;

export const apiUpdateDDDocument = (fileId: string, code: string, data: DDDocumentUpdate) =>
  backend.patch<DDDocument>(`${BASE}/${fileId}/documents/${code}`, data);

export const apiSetDDStage = (id: string, stage: string) => backend.patch<DDFile>(`${BASE}/${id}/stage`, { stage });

export const apiSetDDRisk = (id: string, riskRating: string) =>
  backend.patch<DDFile>(`${BASE}/${id}/risk`, { riskRating });

export const apiSetDDBranchCode = (id: string, branchCode: string) =>
  backend.patch<DDFile>(`${BASE}/${id}/branch-code`, { branchCode });

// The backend stamps the reviewer and date from the signed-in admin.
export const apiRecordDDReview = (id: string, nextReviewDueAt?: string) =>
  backend.patch<DDFile>(`${BASE}/${id}/review`, { nextReviewDueAt });

export type DDSignatureUpdate = Partial<Pick<DDSignatureDoc, 'label' | 'method' | 'sentAt' | 'signedAt' | 'notes'> & { status: string }>;

export const apiAddDDSignature = (ddFileId: string, data: { label: string; method?: string }) =>
  backend.post<DDSignatureDoc>(`${BASE}/${ddFileId}/signatures`, data);

export const apiUpdateDDSignature = (sigId: string, data: DDSignatureUpdate) =>
  backend.patch<DDSignatureDoc>(`${BASE}/signatures/${sigId}`, data);

export const apiDeleteDDSignature = (sigId: string) => backend.del(`${BASE}/signatures/${sigId}`);

export const apiListRiskAssessments = (ddFileId: string) =>
  backend.get<RiskAssessment[]>(`${BASE}/${ddFileId}/risk-assessments`);

export const apiCreateRiskAssessment = (ddFileId: string, data: { factors: RiskFactor[]; notes?: string }) =>
  backend.post<RiskAssessment>(`${BASE}/${ddFileId}/risk-assessments`, data);

export const apiAgentProfile = (ddFileId: string) => backend.get<AgentProfile>(`/admin/agent-profile/${ddFileId}`);
