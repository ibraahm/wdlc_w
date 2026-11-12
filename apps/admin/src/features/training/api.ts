import { backend, query } from '@/lib/backend';
import type {
  AdminAgent,
  AssignmentInput,
  CertConfig,
  CertLayout,
  Completion,
  ComplianceSummary,
  Course,
  CourseCertConfig,
  CourseInput,
  CourseWithCurriculum,
  ExceptionInput,
  Lesson,
  LessonInput,
  Resource,
  ResourceInput,
  Section,
  SectionInput,
  TrainingAssignment,
  TrainingException,
  TrainingReport,
} from './types';

const BASE = '/admin/training';

/** Portal users, as targets for assignments and exceptions. */
export const apiListAgents = () => backend.get<AdminAgent[]>('/admin/agents');

export const apiListCourses = () => backend.get<Course[]>(`${BASE}/courses`);
export const apiGetCourse = (id: string) => backend.get<CourseWithCurriculum>(`${BASE}/courses/${id}`);
export const apiCreateCourse = (data: CourseInput) => backend.post<Course>(`${BASE}/courses`, data);
export const apiUpdateCourse = (id: string, data: Partial<CourseInput>) =>
  backend.patch<Course>(`${BASE}/courses/${id}`, data);
export const apiDeleteCourse = (id: string) => backend.del(`${BASE}/courses/${id}`);

export const apiCreateSection = (courseId: string, data: SectionInput) =>
  backend.post<Section>(`${BASE}/courses/${courseId}/sections`, data);
export const apiUpdateSection = (id: string, data: Partial<SectionInput>) =>
  backend.patch<Section>(`${BASE}/sections/${id}`, data);
export const apiDeleteSection = (id: string) => backend.del(`${BASE}/sections/${id}`);

export const apiCreateLesson = (sectionId: string, data: LessonInput) =>
  backend.post<Lesson>(`${BASE}/sections/${sectionId}/lessons`, data);
export const apiUpdateLesson = (id: string, data: Partial<LessonInput>) =>
  backend.patch<Lesson>(`${BASE}/lessons/${id}`, data);
export const apiDeleteLesson = (id: string) => backend.del(`${BASE}/lessons/${id}`);

export const apiListTrainingResources = () => backend.get<Resource[]>(`${BASE}/resources`);
export const apiCreateResource = (data: ResourceInput) => backend.post<Resource>(`${BASE}/resources`, data);
export const apiUpdateResource = (id: string, data: Partial<ResourceInput>) =>
  backend.patch<Resource>(`${BASE}/resources/${id}`, data);
export const apiDeleteResource = (id: string) => backend.del(`${BASE}/resources/${id}`);

export const apiListAssignments = () => backend.get<TrainingAssignment[]>(`${BASE}/assignments`);
export const apiCreateAssignment = (data: AssignmentInput) =>
  backend.post<TrainingAssignment>(`${BASE}/assignments`, data);

export type AssignmentUpdate = Partial<{ reason: string; note: string; dueAt: string | null; active: boolean }>;

export const apiUpdateAssignment = (id: string, data: AssignmentUpdate) =>
  backend.patch<TrainingAssignment>(`${BASE}/assignments/${id}`, data);

export const apiListExceptions = () => backend.get<TrainingException[]>(`${BASE}/exceptions`);
export const apiCreateException = (data: ExceptionInput) =>
  backend.post<TrainingException>(`${BASE}/exceptions`, data);
export const apiDecideException = (id: string, status: 'APPROVED' | 'REJECTED', note?: string) =>
  backend.patch<TrainingException>(`${BASE}/exceptions/${id}/decision`, { status, note });

export const apiComplianceSummary = () => backend.get<ComplianceSummary>(`${BASE}/compliance`);

export type CompletionFilter = { state?: string; branchCode?: string; courseId?: string; passedOnly?: boolean };

export const apiTrainingCompletions = (filter: CompletionFilter = {}) =>
  backend.get<Completion[]>(`${BASE}/completions${query(filter)}`);

export const apiTrainingReport = () => backend.get<TrainingReport>(`${BASE}/report`);

export type CertConfigUpdate = Partial<Pick<CertConfig, 'templateImage' | 'brandLogo' | 'brandAddress'>> & {
  layout?: CertLayout;
};

export const apiGetCertificateConfig = () => backend.get<CertConfig>(`${BASE}/certificate`);
export const apiSaveCertificateConfig = (data: CertConfigUpdate) =>
  backend.patch<CertConfig>(`${BASE}/certificate`, data);

// A course may override the global certificate; without one it falls back to the default.
const courseCert = (courseId: string) => `${BASE}/certificate/course/${encodeURIComponent(courseId)}/config`;

export const apiGetCourseCertConfig = (courseId: string) => backend.get<CourseCertConfig>(courseCert(courseId));
export const apiSaveCourseCertConfig = (courseId: string, data: Pick<CertConfigUpdate, 'templateImage' | 'layout'>) =>
  backend.patch<CourseCertConfig>(courseCert(courseId), data);
export const apiResetCourseCertConfig = (courseId: string) => backend.del<CourseCertConfig>(courseCert(courseId));
