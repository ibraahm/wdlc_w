'use server';

import { runAction, runActionWithResult } from '@/lib/action';
import * as api from './api';
import type { CreateDDFileInput, RiskFactor } from './types';
import { paths } from '@/lib/routes';

const PATHS = [paths.dd];

/** Resolves to the new file's id. */
export async function createDDFileAction(data: CreateDDFileInput) {
  return runActionWithResult(async () => (await api.apiCreateDDFile(data)).id, PATHS);
}

export async function updateDDDocumentAction(fileId: string, code: string, data: api.DDDocumentUpdate) {
  return runAction(() => api.apiUpdateDDDocument(fileId, code, data), PATHS);
}

export async function setDDStageAction(id: string, stage: string) {
  return runAction(() => api.apiSetDDStage(id, stage), PATHS);
}

export async function setDDRiskAction(id: string, riskRating: string) {
  return runAction(() => api.apiSetDDRisk(id, riskRating), PATHS);
}

export async function setDDBranchCodeAction(id: string, branchCode: string) {
  return runAction(() => api.apiSetDDBranchCode(id, branchCode.trim().toLowerCase()), PATHS);
}

export async function recordDDReviewAction(id: string, nextReviewDueAt?: string) {
  return runAction(() => api.apiRecordDDReview(id, nextReviewDueAt), PATHS);
}

export async function addDDSignatureAction(fileId: string, data: { label: string; method?: string }) {
  return runAction(() => api.apiAddDDSignature(fileId, data), PATHS);
}

export async function updateDDSignatureAction(sigId: string, data: api.DDSignatureUpdate) {
  return runAction(() => api.apiUpdateDDSignature(sigId, data), PATHS);
}

export async function deleteDDSignatureAction(sigId: string) {
  return runAction(() => api.apiDeleteDDSignature(sigId), PATHS);
}

export async function loadRiskAssessmentsAction(ddFileId: string) {
  return runActionWithResult(() => api.apiListRiskAssessments(ddFileId));
}

export async function createRiskAssessmentAction(ddFileId: string, factors: RiskFactor[], notes?: string) {
  return runAction(() => api.apiCreateRiskAssessment(ddFileId, { factors, notes }), PATHS);
}
