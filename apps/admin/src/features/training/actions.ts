'use server';

import { runAction, runActionWithResult } from '@/lib/action';
import * as api from './api';
import type { AssignmentInput, CourseInput, ExceptionInput, LessonInput, ResourceInput, SectionInput } from './types';
import { paths } from '@/lib/routes';

const PATHS = [paths.training];

export async function createCourseAction(data: CourseInput) {
  return runAction(() => api.apiCreateCourse(data), PATHS);
}

export async function updateCourseAction(id: string, data: Partial<CourseInput>) {
  return runAction(() => api.apiUpdateCourse(id, data), PATHS);
}

export async function deleteCourseAction(id: string) {
  return runAction(() => api.apiDeleteCourse(id), PATHS);
}

export async function getCourseCurriculumAction(courseId: string) {
  return runActionWithResult(() => api.apiGetCourse(courseId));
}

export async function createSectionAction(courseId: string, data: SectionInput) {
  return runAction(() => api.apiCreateSection(courseId, data), PATHS);
}

// The remaining curriculum edits don't revalidate: the editor reloads the
// course itself after each one.
export async function updateSectionAction(id: string, data: Partial<SectionInput>) {
  return runAction(() => api.apiUpdateSection(id, data));
}

export async function deleteSectionAction(id: string) {
  return runAction(() => api.apiDeleteSection(id));
}

export async function createLessonAction(sectionId: string, data: LessonInput) {
  return runAction(() => api.apiCreateLesson(sectionId, data));
}

export async function updateLessonAction(id: string, data: Partial<LessonInput>) {
  return runAction(() => api.apiUpdateLesson(id, data));
}

export async function deleteLessonAction(id: string) {
  return runAction(() => api.apiDeleteLesson(id));
}

export async function createResourceAction(data: ResourceInput) {
  return runAction(() => api.apiCreateResource(data), PATHS);
}

export async function updateResourceAction(id: string, data: Partial<ResourceInput>) {
  return runAction(() => api.apiUpdateResource(id, data), PATHS);
}

export async function deleteResourceAction(id: string) {
  return runAction(() => api.apiDeleteResource(id), PATHS);
}

export async function createAssignmentAction(data: AssignmentInput) {
  return runAction(() => api.apiCreateAssignment(data), PATHS);
}

export async function updateAssignmentAction(id: string, data: api.AssignmentUpdate) {
  return runAction(() => api.apiUpdateAssignment(id, data), PATHS);
}

export async function createExceptionAction(data: ExceptionInput) {
  return runAction(() => api.apiCreateException(data), PATHS);
}

export async function decideExceptionAction(id: string, status: 'APPROVED' | 'REJECTED', note?: string) {
  return runAction(() => api.apiDecideException(id, status, note), PATHS);
}

export async function loadCompletionsAction(filter: api.CompletionFilter) {
  return runActionWithResult(() => api.apiTrainingCompletions(filter));
}

export async function saveCertificateAction(data: api.CertConfigUpdate) {
  return runAction(() => api.apiSaveCertificateConfig(data), PATHS);
}

export async function saveCourseCertAction(courseId: string, data: Pick<api.CertConfigUpdate, 'templateImage' | 'layout'>) {
  return runAction(() => api.apiSaveCourseCertConfig(courseId, data), PATHS);
}

export async function resetCourseCertAction(courseId: string) {
  return runAction(() => api.apiResetCourseCertConfig(courseId), PATHS);
}
