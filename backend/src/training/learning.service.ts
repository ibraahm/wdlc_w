import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { createHash } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CertificateService } from './certificate.service';
import { RequestMeta } from '../common/request-meta.decorator';
import { csvList } from '../common/text.util';
import { EXCEPTION_STATUS, EXCEPTION_TYPE, excuses, isExceptionActive, matchesAudience, parseQuestions, targeting, translationGroupKey } from './training-rules';
import { PUBLISH_STATUS } from '../common/publish-status';

type CourseWithCurriculum = {
  id: string; slug: string; title: string; category: string; description: string | null;
  contentHtml: string; questions: string; passingScore: number; audience: string;
  targetStates: string | null; targetBranches: string | null; status: string; order: number;
  language: string; translationGroup: string | null; dueAt: Date | null; requireLessons: boolean;
  requireAck: boolean; policyStatement: string | null;
  sections: { id: string; title: string; order: number; lessons: {
    id: string; title: string; order: number; contentHtml: string; videoUrl: string | null; durationMinutes: number | null;
  }[] }[];
};

/** What an agent or teller does in the portal: take courses, acknowledge policies, read resources. */
@Injectable()
export class LearningService {
  constructor(private prisma: PrismaService, private audit: AuditService, private certificate: CertificateService) {}

  private async resolveAudience(agentId: string): Promise<{ branchCode: string | null; states: string[]; language: string }> {
    const user = await this.prisma.agentUser.findUnique({
      where: { id: agentId },
      select: { branchCode: true, preferredLanguage: true },
    });
    const branchCode = user?.branchCode ?? null;
    let states: string[] = [];
    if (branchCode) {
      const file = await this.prisma.agentDDFile.findUnique({ where: { branchCode }, select: { states: true } });
      states = csvList(file?.states);
    }
    return { branchCode, states, language: user?.preferredLanguage || 'en' };
  }

  // Pick the best language variant of a course group for a given preference.
  private pickVariant<T extends { language: string; order: number }>(group: T[], pref: string): T {
    return (
      group.find((c) => c.language === pref) ||
      group.find((c) => c.language === 'en') ||
      [...group].sort((a, b) => a.order - b.order)[0]
    );
  }

  // Map of courseId -> the most specific active assignment for this agent
  // (agent-specific beats branch; earlier deadline wins among equals).
  private async assignmentsForAgent(agentId: string, branchCode: string | null) {
    const rows = await this.prisma.trainingAssignment.findMany({
      where: { active: true, ...targeting(agentId, branchCode) },
    });
    const byCourse = new Map<string, (typeof rows)[number]>();
    const specificity = (a: (typeof rows)[number]) => (a.agentId ? 2 : 1);
    for (const a of rows) {
      const cur = byCourse.get(a.courseId);
      if (!cur) { byCourse.set(a.courseId, a); continue; }
      if (specificity(a) > specificity(cur)) byCourse.set(a.courseId, a);
      else if (specificity(a) === specificity(cur) && a.dueAt && (!cur.dueAt || a.dueAt < cur.dueAt)) {
        byCourse.set(a.courseId, a);
      }
    }
    return byCourse;
  }

  private async hasActiveAssignment(agentId: string, courseId: string, branchCode: string | null): Promise<boolean> {
    const a = await this.prisma.trainingAssignment.findFirst({
      where: { courseId, active: true, ...targeting(agentId, branchCode) },
      select: { id: true },
    });
    return !!a;
  }

  // A course is accessible to an agent if the audience matches OR it is
  // explicitly assigned to them or their branch.
  /** The course, if it is published and this agent may take it; otherwise a 404 that does not say which. */
  private async openCourse<C extends { id: string; status: string; audience: string; targetStates: string | null; targetBranches: string | null }>(
    agentId: string,
    course: C | null,
    branchCode: string | null,
    states: string[],
  ): Promise<C> {
    if (!course || course.status !== PUBLISH_STATUS.PUBLISHED || !(await this.agentCanAccess(agentId, course, branchCode, states))) {
      throw new NotFoundException('Course not found or not assigned to you');
    }
    return course;
  }

  private async agentCanAccess(
    agentId: string,
    course: { id: string; audience: string; targetStates: string | null; targetBranches: string | null },
    branchCode: string | null,
    states: string[],
  ): Promise<boolean> {
    if (matchesAudience(course, branchCode, states)) return true;
    return this.hasActiveAssignment(agentId, course.id, branchCode);
  }

  async listCoursesForAgent(agentId: string) {
    const { branchCode, states, language } = await this.resolveAudience(agentId);
    const courses = (await this.prisma.course.findMany({
      where: { status: PUBLISH_STATUS.PUBLISHED },
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
      include: { sections: { orderBy: { order: 'asc' }, include: { lessons: { orderBy: { order: 'asc' } } } } },
    })) as unknown as CourseWithCurriculum[];

    // Explicit assignments (additive). A course is shown if the
    // audience matches OR an active assignment targets the agent or branch.
    const assignmentByCourse = await this.assignmentsForAgent(agentId, branchCode);
    // Approved, unexpired exceptions (waive or extend the deadline).
    const exceptionByCourse = await this.activeExceptionsForAgent(agentId, branchCode);
    const shown = courses.filter((c) => matchesAudience(c, branchCode, states) || assignmentByCourse.has(c.id));
    const shownIds = shown.map((c) => c.id);

    const [completions, progress] = await Promise.all([
      this.prisma.courseCompletion.findMany({ where: { agentId, courseId: { in: shownIds } } }),
      this.prisma.lessonProgress.findMany({ where: { agentId } }),
    ]);
    const passedCourseIds = new Set(completions.filter((c) => c.passed).map((c) => c.courseId));
    const bestScoreByCourse = new Map<string, number>();
    for (const c of completions) {
      if (c.passed) bestScoreByCourse.set(c.courseId, Math.max(bestScoreByCourse.get(c.courseId) ?? 0, c.score));
    }
    const doneLessons = new Set(progress.map((p) => p.lessonId));

    // Group translations and present one card per group.
    const groups = new Map<string, CourseWithCurriculum[]>();
    for (const c of shown) {
      const key = translationGroupKey(c);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(c);
    }

    const now = new Date();
    const cards = Array.from(groups.values()).map((group) => {
      const variant = this.pickVariant(group, language);
      const lessons = variant.sections.flatMap((s) => s.lessons);
      const lessonsDone = lessons.filter((l) => doneLessons.has(l.id)).length;
      const passed = group.some((c) => passedCourseIds.has(c.id));
      const bestScore = Math.max(0, ...group.map((c) => bestScoreByCourse.get(c.id) ?? 0)) || null;
      const progressPct = lessons.length
        ? Math.round((lessonsDone / lessons.length) * 100)
        : passed ? 100 : 0;
      // Explicit assignment (if any) overrides the course deadline and carries the reason.
      const assignment = group.map((c) => assignmentByCourse.get(c.id)).find(Boolean) ?? null;
      // Approved exception (if any): waiver/equivalency excuses; extension moves the deadline.
      const exception = group.map((c) => exceptionByCourse.get(c.id)).find(Boolean) ?? null;
      const excused = !!exception && excuses(exception);
      const baseDue = assignment?.dueAt ?? variant.dueAt;
      const dueAt = exception?.type === EXCEPTION_TYPE.EXTENSION ? exception.expiresAt ?? baseDue : baseDue;
      const overdue = !passed && !excused && !!dueAt && dueAt < now;
      return {
        slug: variant.slug,
        title: variant.title,
        category: variant.category,
        description: variant.description,
        language: variant.language,
        languages: group.map((c) => c.language).sort(),
        passingScore: variant.passingScore,
        questionCount: parseQuestions(variant.questions).length,
        lessonCount: lessons.length,
        lessonsDone,
        progressPct,
        completed: passed,
        bestScore: passed ? bestScore : null,
        dueAt,
        overdue,
        assignedReason: assignment?.reason ?? null,
        excused,
        excusedType: excused ? exception!.type : null,
        order: variant.order,
      };
    });
    return cards.sort((a, b) => a.order - b.order);
  }

  private buildOutline(sections: { title: string; lessons: { title: string }[] }[]) {
    return sections.map((s) => ({ title: s.title, lessons: s.lessons.map((l) => l.title) }));
  }

  private contentHashOf(title: string, contentHtml: string, questions: string, outline: unknown): string {
    return createHash('sha256')
      .update(JSON.stringify({ title, contentHtml, questions, outline }))
      .digest('hex');
  }

  // Returns the current content version, minting a new append-only snapshot when
  // the acknowledgeable content (title/overview/quiz/outline) has changed.
  private async ensureVersion(courseId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      include: {
        sections: {
          orderBy: { order: 'asc' },
          include: { lessons: { orderBy: { order: 'asc' }, select: { title: true } } },
        },
      },
    });
    if (!course) throw new NotFoundException('Course not found');
    const outline = this.buildOutline(course.sections);
    const hash = this.contentHashOf(course.title, course.contentHtml, course.questions, outline);
    const latest = await this.prisma.courseVersion.findFirst({
      where: { courseId },
      orderBy: { version: 'desc' },
    });
    if (latest && latest.contentHash === hash) return latest;
    const nextNum = (latest?.version ?? 0) + 1;
    try {
      return await this.prisma.courseVersion.create({
        data: {
          courseId,
          version: nextNum,
          title: course.title,
          contentHtml: course.contentHtml,
          questions: course.questions,
          outline: JSON.stringify(outline),
          contentHash: hash,
          note: null,
          createdBy: null,
        },
      });
    } catch {
      // Concurrent mint raced us to this version number; return the latest.
      const current = await this.prisma.courseVersion.findFirst({
        where: { courseId },
        orderBy: { version: 'desc' },
      });
      if (current) return current;
      throw new Error('Failed to create course version');
    }
  }

  private async activeExceptionsForAgent(agentId: string, branchCode: string | null) {
    const now = new Date();
    const rows = await this.prisma.trainingException.findMany({
      where: { status: EXCEPTION_STATUS.APPROVED, ...targeting(agentId, branchCode) },
    });
    const byCourse = new Map<string, (typeof rows)[number]>();
    for (const e of rows) {
      if (!isExceptionActive(e, now)) continue;
      const cur = byCourse.get(e.courseId);
      // Prefer agent-specific over branch-wide.
      if (!cur || (e.agentId && !cur.agentId)) byCourse.set(e.courseId, e);
    }
    return byCourse;
  }

  async acknowledgePolicy(agentId: string, slug: string, meta: RequestMeta) {
    const { branchCode, states } = await this.resolveAudience(agentId);
    const found = await this.prisma.course.findUnique({ where: { slug } });
    const course = await this.openCourse(agentId, found, branchCode, states);
    const version = await this.ensureVersion(course.id);
    const effective = version.effectiveAt.toISOString().slice(0, 10);
    const statement =
      (course.policyStatement && course.policyStatement.trim()) ||
      `I have reviewed and understood the training and policy content of "${course.title}" (version ${version.version}, effective ${effective}).`;
    const ack = await this.prisma.policyAcknowledgment.upsert({
      where: { agentId_courseVersionId: { agentId, courseVersionId: version.id } },
      create: {
        courseId: course.id,
        courseVersionId: version.id,
        versionNumber: version.version,
        agentId,
        statement,
        branchCode,
        ip: meta.ip,
        userAgent: meta.userAgent,
      },
      update: {},
    });
    this.audit.log({
      action: 'training.policy.acknowledge', agentId, entity: 'Course', entityId: course.id,
      after: { version: version.version, statement }, ip: meta.ip, userAgent: meta.userAgent,
    });
    return { acknowledged: true, version: version.version, acknowledgedAt: ack.acknowledgedAt, statement };
  }

  async getCourseForAgent(agentId: string, slug: string) {
    const { branchCode, states } = await this.resolveAudience(agentId);
    const found = (await this.prisma.course.findUnique({
      where: { slug },
      include: { sections: { orderBy: { order: 'asc' }, include: { lessons: { orderBy: { order: 'asc' } } } } },
    })) as unknown as CourseWithCurriculum | null;
    const course = await this.openCourse(agentId, found, branchCode, states);

    const progress = await this.prisma.lessonProgress.findMany({ where: { agentId } });
    const doneLessons = new Set(progress.map((p) => p.lessonId));

    // Sibling language variants (for the language switcher).
    let siblings: { slug: string; language: string }[] = [];
    if (course.translationGroup) {
      const group = await this.prisma.course.findMany({
        where: { translationGroup: course.translationGroup, status: PUBLISH_STATUS.PUBLISHED },
        select: { slug: true, language: true },
      });
      siblings = group;
    }

    const sections = course.sections.map((s) => ({
      id: s.id,
      title: s.title,
      lessons: s.lessons.map((l) => ({
        id: l.id,
        title: l.title,
        contentHtml: l.contentHtml,
        videoUrl: l.videoUrl,
        durationMinutes: l.durationMinutes,
        completed: doneLessons.has(l.id),
      })),
    }));
    const allLessons = course.sections.flatMap((s) => s.lessons);
    const lessonsDone = allLessons.filter((l) => doneLessons.has(l.id)).length;

    const questions = parseQuestions(course.questions).map((q, i) => ({ i, q: q.q, options: q.options }));
    // The learner's standing on this course: a passing attempt outranks a fail,
    // then the highest score, then the most recent — so a later failed retake
    // never hides a pass they already earned.
    const last = await this.prisma.courseCompletion.findFirst({
      where: { agentId, courseId: course.id },
      orderBy: [{ passed: 'desc' }, { score: 'desc' }, { completedAt: 'desc' }],
    });

    // Current content version + this agent's acknowledgment of it.
    const version = await this.ensureVersion(course.id);
    const ack = course.requireAck
      ? await this.prisma.policyAcknowledgment.findUnique({
          where: { agentId_courseVersionId: { agentId, courseVersionId: version.id } },
        })
      : null;
    const effective = version.effectiveAt.toISOString().slice(0, 10);
    const defaultStatement = `I have reviewed and understood the training and policy content of "${course.title}" (version ${version.version}, effective ${effective}).`;

    return {
      slug: course.slug,
      title: course.title,
      category: course.category,
      description: course.description,
      contentHtml: course.contentHtml,
      language: course.language,
      languages: siblings,
      passingScore: course.passingScore,
      requireLessons: course.requireLessons,
      dueAt: course.dueAt,
      sections,
      lessonCount: allLessons.length,
      lessonsDone,
      questions,
      lastAttempt: last ? { score: last.score, passed: last.passed, completedAt: last.completedAt } : null,
      certificateAvailable: !!last?.passed,
      requireAck: course.requireAck,
      version: version.version,
      versionEffectiveAt: version.effectiveAt,
      policyStatement: (course.policyStatement && course.policyStatement.trim()) || defaultStatement,
      acknowledgedVersion: ack ? version.version : null,
      acknowledgedAt: ack?.acknowledgedAt ?? null,
    };
  }

  // Verify a lesson belongs to a published, assigned course before recording.
  private async assertLessonAccess(agentId: string, lessonId: string) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      include: { section: { include: { course: true } } },
    });
    if (!lesson) throw new NotFoundException('Lesson not found');
    const course = lesson.section.course;
    const { branchCode, states } = await this.resolveAudience(agentId);
    if (course.status !== PUBLISH_STATUS.PUBLISHED || !(await this.agentCanAccess(agentId, course, branchCode, states))) {
      throw new NotFoundException('Lesson not available to you');
    }
    return { lesson, course };
  }

  async markLessonComplete(agentId: string, lessonId: string, meta: RequestMeta) {
    await this.assertLessonAccess(agentId, lessonId);
    const existing = await this.prisma.lessonProgress.findUnique({
      where: { lessonId_agentId: { lessonId, agentId } },
    });
    await this.prisma.lessonProgress.upsert({
      where: { lessonId_agentId: { lessonId, agentId } },
      create: { lessonId, agentId },
      update: {},
    });
    // Audit only the first completion so the lifecycle log isn't noisy on revisits.
    if (!existing) {
      this.audit.log({
        action: 'training.lesson.complete', agentId, entity: 'Lesson', entityId: lessonId,
        ip: meta.ip, userAgent: meta.userAgent,
      });
    }
    return { ok: true };
  }

  async submitQuiz(agentId: string, slug: string, answers: number[], meta: RequestMeta) {
    const { branchCode, states } = await this.resolveAudience(agentId);
    const found = (await this.prisma.course.findUnique({
      where: { slug },
      include: { sections: { include: { lessons: { select: { id: true } } } } },
    })) as any;
    const course = await this.openCourse(agentId, found, branchCode, states);
    const questions = parseQuestions(course.questions);
    if (questions.length === 0) throw new BadRequestException('This course has no quiz questions');
    if (!Array.isArray(answers) || answers.length !== questions.length) {
      throw new BadRequestException('Please answer every question');
    }

    if (course.requireLessons) {
      const lessonIds: string[] = course.sections.flatMap((s: any) => s.lessons.map((l: any) => l.id));
      if (lessonIds.length > 0) {
        const done = await this.prisma.lessonProgress.count({ where: { agentId, lessonId: { in: lessonIds } } });
        if (done < lessonIds.length) {
          throw new BadRequestException('Please complete every lesson before taking the quiz');
        }
      }
    }

    // Gate completion on policy acknowledgment, and stamp the exact
    // content version this attempt was assessed against.
    const version = await this.ensureVersion(course.id);
    if (course.requireAck) {
      const ack = await this.prisma.policyAcknowledgment.findUnique({
        where: { agentId_courseVersionId: { agentId, courseVersionId: version.id } },
      });
      if (!ack) {
        throw new BadRequestException('Please acknowledge the policy statement before completing this course');
      }
    }

    let correct = 0;
    questions.forEach((q, i) => { if (answers[i] === q.answer) correct++; });
    const score = Math.round((correct / questions.length) * 100);
    const passed = score >= course.passingScore;
    const prior = await this.prisma.courseCompletion.count({ where: { agentId, courseId: course.id } });

    const completion = await this.prisma.courseCompletion.create({
      data: {
        courseId: course.id, agentId, branchCode,
        agentState: states.join(',') || null,
        score, passed, answers: JSON.stringify(answers), attempt: prior + 1,
        courseVersionId: version.id, versionNumber: version.version,
      },
    });
    this.audit.log({
      action: 'training.quiz.submit', agentId, entity: 'Course', entityId: course.id,
      after: { score, passed, attempt: prior + 1 }, ip: meta.ip, userAgent: meta.userAgent,
    });

    return {
      score, passed, passingScore: course.passingScore, correct, total: questions.length,
      results: questions.map((q, i) => ({ i, correct: answers[i] === q.answer })),
      certificateAvailable: passed,
      completionId: completion.id,
    };
  }

  async getCertificate(agentId: string, slug: string, meta: RequestMeta): Promise<{ pdf: Buffer; filename: string }> {
    const { branchCode, states } = await this.resolveAudience(agentId);
    const course = await this.prisma.course.findUnique({ where: { slug } });
    if (!course || !(await this.agentCanAccess(agentId, course, branchCode, states))) throw new NotFoundException('Course not found');
    const completion = await this.prisma.courseCompletion.findFirst({
      where: { agentId, courseId: course.id, passed: true },
      orderBy: { score: 'desc' },
    });
    if (!completion) throw new BadRequestException('You have not passed this course yet');
    const agent = await this.prisma.agentUser.findUnique({ where: { id: agentId } });
    if (!agent) throw new NotFoundException('Account not found');

    const pdf = await this.certificate.renderForCourse(course.id, {
      learnerName: `${agent.firstName} ${agent.lastName}`,
      courseTitle: course.title,
      category: course.category,
      description: course.description,
      score: completion.score,
      completedAt: completion.completedAt,
      branchCode: completion.branchCode,
      certificateId: completion.id.slice(-10).toUpperCase(),
    });
    this.audit.log({
      action: 'training.certificate.download', agentId, entity: 'Course', entityId: course.id,
      after: { completionId: completion.id, score: completion.score }, ip: meta.ip, userAgent: meta.userAgent,
    });
    return { pdf, filename: `certificate-${course.slug}.pdf` };
  }

  async setLanguage(agentId: string, language: string) {
    const lang = (language || 'en').slice(0, 8);
    await this.prisma.agentUser.update({ where: { id: agentId }, data: { preferredLanguage: lang } });
    return { ok: true, language: lang };
  }

  async listResourcesForAgent(agentId: string) {
    const { branchCode, states } = await this.resolveAudience(agentId);
    const resources = await this.prisma.resource.findMany({
      where: { status: PUBLISH_STATUS.PUBLISHED },
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
    });
    const assigned = resources.filter((r) => matchesAudience(r, branchCode, states));
    const acks = await this.prisma.resourceAck.findMany({
      where: { agentId, resourceId: { in: assigned.map((r) => r.id) } },
    });
    const ackedIds = new Set(acks.map((a) => a.resourceId));
    return assigned.map((r) => ({
      id: r.id, title: r.title, category: r.category, description: r.description, url: r.url,
      allowDownload: r.allowDownload,
      acknowledged: ackedIds.has(r.id),
    }));
  }

  // Single resource for the in-portal viewer (audience-checked).
  async getResourceForAgent(agentId: string, resourceId: string) {
    const { branchCode, states } = await this.resolveAudience(agentId);
    const resource = await this.prisma.resource.findUnique({ where: { id: resourceId } });
    if (!resource || resource.status !== PUBLISH_STATUS.PUBLISHED || !matchesAudience(resource, branchCode, states)) {
      throw new NotFoundException('Resource not found or not assigned to you');
    }
    const ack = await this.prisma.resourceAck.findUnique({
      where: { resourceId_agentId: { resourceId, agentId } },
    });
    return {
      id: resource.id, title: resource.title, category: resource.category,
      description: resource.description, url: resource.url, allowDownload: resource.allowDownload,
      acknowledged: !!ack,
    };
  }

  async acknowledgeResource(agentId: string, resourceId: string, meta: RequestMeta) {
    const { branchCode, states } = await this.resolveAudience(agentId);
    const resource = await this.prisma.resource.findUnique({ where: { id: resourceId } });
    if (!resource || resource.status !== PUBLISH_STATUS.PUBLISHED || !matchesAudience(resource, branchCode, states)) {
      throw new NotFoundException('Resource not found or not assigned to you');
    }
    const ack = await this.prisma.resourceAck.upsert({
      where: { resourceId_agentId: { resourceId, agentId } },
      create: { resourceId, agentId, branchCode },
      update: {},
    });
    this.audit.log({
      action: 'training.resource.ack', agentId, entity: 'Resource', entityId: resourceId,
      ip: meta.ip, userAgent: meta.userAgent,
    });
    return { acknowledged: true, acknowledgedAt: ack.acknowledgedAt };
  }
}
