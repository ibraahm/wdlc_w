export type AdminAgent = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  status: string;
  active: boolean;
  emailVerified: boolean;
  businessName: string | null;
  city: string | null;
  state: string | null;
  showOnMap: boolean;
  latitude: number | null;
  longitude: number | null;
  createdAt: string;
};

export type TrainingAssignment = {
  id: string;
  courseId: string;
  courseTitle: string;
  courseSlug: string;
  agentId: string | null;
  agentName: string | null;
  agentEmail: string | null;
  branchCode: string | null;
  reason: string;
  note: string | null;
  dueAt: string | null;
  active: boolean;
  assignedBy: string | null;
  createdAt: string;
};

export type AssignmentInput = {
  courseId: string;
  agentId?: string;
  branchCode?: string;
  reason: string;
  note?: string;
  dueAt?: string | null;
};

export type ComplianceCourse = {
  id: string;
  courseId: string;
  title: string;
  category: string;
  requireAck: boolean;
  dueAt: string | null;
  requiredCount: number;
  completedCount: number;
  completionPct: number;
  overdueCount: number;
  excusedCount: number;
  ackCount: number | null;
  ackPct: number | null;
  versionEffectiveAt: string | null;
  stale: boolean;
};

export type ComplianceSummary = {
  generatedAt: string;
  totals: {
    courses: number;
    required: number;
    completed: number;
    overdue: number;
    excused: number;
    completionPct: number;
    staleCourses: number;
  };
  courses: ComplianceCourse[];
};

export type TrainingException = {
  id: string;
  courseId: string;
  courseTitle: string;
  agentId: string | null;
  agentName: string | null;
  agentEmail: string | null;
  branchCode: string | null;
  type: string;
  reason: string;
  note: string | null;
  status: string;
  expiresAt: string | null;
  expired: boolean;
  requestedBy: string | null;
  decidedBy: string | null;
  decidedAt: string | null;
  createdAt: string;
};

export type ExceptionInput = {
  courseId: string;
  agentId?: string;
  branchCode?: string;
  type: string;
  reason: string;
  note?: string;
  expiresAt?: string | null;
};

export type CertField = {
  show: boolean;
  yPct: number;
  xPct?: number;
  fontSize: number;
  color: string;
  align: 'left' | 'center' | 'right';
  bold?: boolean;
};

export type CertLayout = {
  name: CertField;
  course: CertField;
  details: CertField;
  certId: CertField;
};

export type CertConfig = {
  templateImage: string | null;
  layout: CertLayout;
  brandLogo: string | null;
  brandAddress: string | null;
};

export type CourseCertConfig = {
  hasOverride: boolean;
  templateImage: string | null;
  layout: CertLayout;
};

export type QuizQuestion = { q: string; options: string[]; answer: number };

export type Course = {
  id: string;
  slug: string;
  title: string;
  category: string;
  description?: string | null;
  contentHtml: string;
  questions: string; // JSON string of QuizQuestion[]
  passingScore: number;
  audience: string; // ALL | STATE | AGENT
  targetStates?: string | null;
  targetBranches?: string | null;
  status: string; // DRAFT | PUBLISHED
  order: number;
  language: string;
  translationGroup?: string | null;
  dueAt?: string | null;
  requireLessons?: boolean;
  requireAck?: boolean;
  policyStatement?: string | null;
  questionCount?: number;
  sectionCount?: number;
  lessonCount?: number;
  passedCount?: number;
  createdAt?: string;
  updatedAt?: string;
};

export type CourseInput = {
  title: string;
  slug?: string;
  category: string;
  description?: string;
  contentHtml: string;
  questions: QuizQuestion[];
  passingScore: number;
  audience: string;
  targetStates?: string;
  targetBranches?: string;
  status: string;
  order?: number;
  language?: string;
  translationGroup?: string;
  dueAt?: string | null;
  requireLessons?: boolean;
  requireAck?: boolean;
  policyStatement?: string | null;
};

export type Lesson = {
  id: string;
  sectionId: string;
  title: string;
  order: number;
  contentHtml: string;
  videoUrl?: string | null;
  durationMinutes?: number | null;
};

export type Section = {
  id: string;
  courseId: string;
  title: string;
  order: number;
  lessons: Lesson[];
};

export type CourseWithCurriculum = Course & { sections: Section[] };

export type LessonInput = { title: string; order?: number; contentHtml?: string; videoUrl?: string; durationMinutes?: number | null };

export type SectionInput = { title: string; order?: number };

export type Resource = {
  id: string;
  title: string;
  category: string;
  description?: string | null;
  url: string;
  allowDownload: boolean;
  audience: string;
  targetStates?: string | null;
  targetBranches?: string | null;
  status: string;
  order: number;
  createdAt?: string;
  updatedAt?: string;
};

export type ResourceInput = {
  title: string;
  category: string;
  description?: string;
  url: string;
  allowDownload?: boolean;
  audience: string;
  targetStates?: string;
  targetBranches?: string;
  status: string;
  order?: number;
};

export type Completion = {
  id: string;
  completedAt: string;
  score: number;
  passed: boolean;
  attempt: number;
  branchCode?: string | null;
  agentState?: string | null;
  course: { title: string; slug: string; category: string; passingScore: number };
  agent: { firstName: string; lastName: string; email: string; role: string; branchCode?: string | null };
};

export type TrainingReport = {
  courses: { id: string; title: string; slug: string; category: string; passedLearners: number; dueAt?: string | null; overdue?: boolean }[];
  byState: { state: string; completions: number }[];
  byBranch: { branchCode: string; completions: number }[];
};
