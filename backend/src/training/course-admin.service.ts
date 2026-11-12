import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { sanitizeRichHtml, safeHttpUrl } from '../common/sanitize';
import { slug } from '../common/text.util';
import { normalizeVideoUrl } from './video.util';
import { UpsertCourseDto, UpsertLessonDto, UpsertResourceDto, UpsertSectionDto } from './dto/training.dto';
import { AUDIENCE, DEFAULT_LANGUAGE, Question, parseDueAt, parseQuestions } from './training-rules';
import { PUBLISH_STATUS } from '../common/publish-status';

const courseSlug = (text: string) => slug(text).slice(0, 80);

/** The listed fields of `source` that were supplied, for a partial update. */
const supplied = <T extends object, K extends keyof T>(source: T, keys: readonly K[]) =>
  Object.fromEntries(keys.filter((k) => source[k] !== undefined).map((k) => [k, source[k]])) as Partial<Pick<T, K>>;

/** Authoring: courses with their sections and lessons, and resources. */
@Injectable()
export class CourseAdminService {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  async listCourses() {
    const courses = await this.prisma.course.findMany({
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
      include: { sections: { include: { lessons: { select: { id: true } } } } },
    });
    const counts = await this.prisma.courseCompletion.groupBy({
      by: ['courseId'], where: { passed: true }, _count: { _all: true },
    });
    const passedByCourse = new Map(counts.map((c) => [c.courseId, c._count._all]));
    return courses.map((c) => ({
      id: c.id, slug: c.slug, title: c.title, category: c.category, description: c.description,
      status: c.status, audience: c.audience, targetStates: c.targetStates, targetBranches: c.targetBranches,
      order: c.order, language: c.language, translationGroup: c.translationGroup, dueAt: c.dueAt,
      passingScore: c.passingScore,
      questionCount: parseQuestions(c.questions).length,
      sectionCount: c.sections.length,
      lessonCount: c.sections.reduce((n, s) => n + s.lessons.length, 0),
      passedCount: passedByCourse.get(c.id) ?? 0,
    }));
  }

  async getCourse(id: string) {
    const course = await this.prisma.course.findUnique({
      where: { id },
      include: { sections: { orderBy: { order: 'asc' }, include: { lessons: { orderBy: { order: 'asc' } } } } },
    });
    if (!course) throw new NotFoundException('Course not found');
    return course;
  }

  private validateCoursePayload(dto: UpsertCourseDto) {
    if (dto.questions !== undefined) {
      const qs = typeof dto.questions === 'string' ? parseQuestions(dto.questions) : dto.questions;
      if (!Array.isArray(qs)) throw new BadRequestException('Questions must be an array');
      qs.forEach((q: Partial<Question> | null, i: number) => {
        if (!q || typeof q.q !== 'string' || !Array.isArray(q.options) || q.options.length < 2) {
          throw new BadRequestException(`Question ${i + 1} needs text and at least two options`);
        }
        if (typeof q.answer !== 'number' || q.answer < 0 || q.answer >= q.options.length) {
          throw new BadRequestException(`Question ${i + 1} has an invalid correct-answer index`);
        }
      });
    }
  }

  async createCourse(dto: UpsertCourseDto, adminId: string) {
    this.validateCoursePayload(dto);
    const title = dto.title;
    if (!title) throw new BadRequestException('A title is required');
    let slug = courseSlug(dto.slug || title);
    if (!slug) throw new BadRequestException('A title is required');
    const clash = await this.prisma.course.findUnique({ where: { slug } });
    if (clash) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
    const course = await this.prisma.course.create({
      data: {
        slug,
        title,
        category: dto.category || 'General',
        description: dto.description ?? null,
        contentHtml: sanitizeRichHtml(dto.contentHtml ?? ''),
        questions: typeof dto.questions === 'string' ? dto.questions : JSON.stringify(dto.questions ?? []),
        passingScore: dto.passingScore ?? 80,
        audience: dto.audience || AUDIENCE.ALL,
        targetStates: dto.targetStates ?? null,
        targetBranches: dto.targetBranches ?? null,
        status: dto.status || PUBLISH_STATUS.DRAFT,
        order: dto.order ?? 0,
        language: dto.language || DEFAULT_LANGUAGE,
        translationGroup: dto.translationGroup || null,
        dueAt: parseDueAt(dto.dueAt) ?? null,
        requireLessons: !!dto.requireLessons,
        requireAck: !!dto.requireAck,
        policyStatement: dto.policyStatement?.trim() || null,
      },
    });
    this.audit.log({ action: 'training.course.create', adminId, entity: 'Course', entityId: course.id, after: { title: course.title } });
    return course;
  }

  async updateCourse(id: string, dto: UpsertCourseDto, adminId: string) {
    const existing = await this.prisma.course.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Course not found');
    this.validateCoursePayload(dto);
    const data: Prisma.CourseUpdateInput = supplied(dto, ['title', 'category', 'description', 'passingScore', 'audience', 'targetStates', 'targetBranches', 'status', 'order', 'language', 'translationGroup']);
    if (dto.contentHtml !== undefined) data.contentHtml = sanitizeRichHtml(dto.contentHtml);
    if (dto.requireLessons !== undefined) data.requireLessons = !!dto.requireLessons;
    if (dto.requireAck !== undefined) data.requireAck = !!dto.requireAck;
    if (dto.policyStatement !== undefined) data.policyStatement = dto.policyStatement?.trim() || null;
    const due = parseDueAt(dto.dueAt);
    if (due !== undefined) data.dueAt = due;
    if (dto.questions !== undefined) {
      data.questions = typeof dto.questions === 'string' ? dto.questions : JSON.stringify(dto.questions);
    }
    if (dto.slug !== undefined) {
      const slug = courseSlug(dto.slug);
      const clash = await this.prisma.course.findUnique({ where: { slug } });
      if (clash && clash.id !== id) throw new BadRequestException('That slug is already in use');
      data.slug = slug;
    }
    const course = await this.prisma.course.update({ where: { id }, data });
    this.audit.log({ action: 'training.course.update', adminId, entity: 'Course', entityId: id, after: data });
    return course;
  }

  async deleteCourse(id: string, adminId: string) {
    const existing = await this.prisma.course.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Course not found');
    // Block deletion when learner evidence exists — completions and policy
    // acknowledgements are audit records and must not be wiped. Unpublish instead.
    const [completions, acks] = await Promise.all([
      this.prisma.courseCompletion.count({ where: { courseId: id } }),
      this.prisma.policyAcknowledgment.count({ where: { courseId: id } }),
    ]);
    if (completions > 0 || acks > 0) {
      throw new BadRequestException(
        `This course has learner evidence (${completions} completion(s), ${acks} acknowledgement(s)) and cannot be deleted. Unpublish it instead.`,
      );
    }
    // No evidence: remove the content versions (now RESTRICT-guarded) then the
    // course (sections/assignments/exceptions still cascade).
    await this.prisma.$transaction([
      this.prisma.courseVersion.deleteMany({ where: { courseId: id } }),
      this.prisma.course.delete({ where: { id } }),
    ]);
    this.audit.log({ action: 'training.course.delete', adminId, entity: 'Course', entityId: id, before: { title: existing.title } });
    return { deleted: true };
  }

  async createSection(courseId: string, dto: UpsertSectionDto, adminId: string) {
    const course = await this.prisma.course.findUnique({ where: { id: courseId } });
    if (!course) throw new NotFoundException('Course not found');
    if (!dto.title?.trim()) throw new BadRequestException('Section title is required');
    const section = await this.prisma.courseSection.create({
      data: { courseId, title: dto.title.trim(), order: dto.order ?? 0 },
    });
    this.audit.log({ action: 'training.section.create', adminId, entity: 'CourseSection', entityId: section.id });
    return section;
  }

  async updateSection(id: string, dto: UpsertSectionDto, adminId: string) {
    const existing = await this.prisma.courseSection.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Section not found');
    const data: Prisma.CourseSectionUpdateInput = {};
    if (dto.title !== undefined) data.title = dto.title;
    if (dto.order !== undefined) data.order = dto.order;
    const section = await this.prisma.courseSection.update({ where: { id }, data });
    this.audit.log({ action: 'training.section.update', adminId, entity: 'CourseSection', entityId: id });
    return section;
  }

  async deleteSection(id: string, adminId: string) {
    const existing = await this.prisma.courseSection.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Section not found');
    await this.prisma.courseSection.delete({ where: { id } });
    this.audit.log({ action: 'training.section.delete', adminId, entity: 'CourseSection', entityId: id });
    return { deleted: true };
  }

  async createLesson(sectionId: string, dto: UpsertLessonDto, adminId: string) {
    const section = await this.prisma.courseSection.findUnique({ where: { id: sectionId } });
    if (!section) throw new NotFoundException('Section not found');
    if (!dto.title?.trim()) throw new BadRequestException('Lesson title is required');
    const lesson = await this.prisma.lesson.create({
      data: {
        sectionId,
        title: dto.title.trim(),
        order: dto.order ?? 0,
        contentHtml: sanitizeRichHtml(dto.contentHtml ?? ''),
        videoUrl: normalizeVideoUrl(dto.videoUrl),
        durationMinutes: dto.durationMinutes ?? null,
      },
    });
    this.audit.log({ action: 'training.lesson.create', adminId, entity: 'Lesson', entityId: lesson.id });
    return lesson;
  }

  async updateLesson(id: string, dto: UpsertLessonDto, adminId: string) {
    const existing = await this.prisma.lesson.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Lesson not found');
    const data: Prisma.LessonUpdateInput = {};
    if (dto.title !== undefined) data.title = dto.title;
    if (dto.order !== undefined) data.order = dto.order;
    if (dto.contentHtml !== undefined) data.contentHtml = sanitizeRichHtml(dto.contentHtml);
    if (dto.videoUrl !== undefined) data.videoUrl = normalizeVideoUrl(dto.videoUrl);
    if (dto.durationMinutes !== undefined) data.durationMinutes = dto.durationMinutes;
    const lesson = await this.prisma.lesson.update({ where: { id }, data });
    this.audit.log({ action: 'training.lesson.update', adminId, entity: 'Lesson', entityId: id });
    return lesson;
  }

  async deleteLesson(id: string, adminId: string) {
    const existing = await this.prisma.lesson.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Lesson not found');
    await this.prisma.lesson.delete({ where: { id } });
    this.audit.log({ action: 'training.lesson.delete', adminId, entity: 'Lesson', entityId: id });
    return { deleted: true };
  }

  async listResources() {
    return this.prisma.resource.findMany({ orderBy: [{ order: 'asc' }, { createdAt: 'asc' }] });
  }

  async createResource(dto: UpsertResourceDto, adminId: string) {
    if (!dto.title || !dto.url) throw new BadRequestException('Title and URL are required');
    const url = safeHttpUrl(dto.url);
    if (!url) throw new BadRequestException('Resource URL must be a valid http(s) link');
    const resource = await this.prisma.resource.create({
      data: {
        title: dto.title, category: dto.category || 'General', description: dto.description ?? null,
        url, allowDownload: dto.allowDownload ?? false,
        audience: dto.audience || AUDIENCE.ALL, targetStates: dto.targetStates ?? null,
        targetBranches: dto.targetBranches ?? null, status: dto.status || PUBLISH_STATUS.DRAFT, order: dto.order ?? 0,
      },
    });
    this.audit.log({ action: 'training.resource.create', adminId, entity: 'Resource', entityId: resource.id, after: { title: resource.title } });
    return resource;
  }

  async updateResource(id: string, dto: UpsertResourceDto, adminId: string) {
    const existing = await this.prisma.resource.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Resource not found');
    const data: Prisma.ResourceUpdateInput = supplied(dto, ['title', 'category', 'description', 'allowDownload', 'audience', 'targetStates', 'targetBranches', 'status', 'order']);
    if (dto.url !== undefined) {
      const url = safeHttpUrl(dto.url);
      if (!url) throw new BadRequestException('Resource URL must be a valid http(s) link');
      data.url = url;
    }
    const resource = await this.prisma.resource.update({ where: { id }, data });
    this.audit.log({ action: 'training.resource.update', adminId, entity: 'Resource', entityId: id, after: data });
    return resource;
  }

  async deleteResource(id: string, adminId: string) {
    const existing = await this.prisma.resource.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Resource not found');
    const acks = await this.prisma.resourceAck.count({ where: { resourceId: id } });
    if (acks > 0) {
      throw new BadRequestException(`This resource has ${acks} acknowledgement(s) on record and cannot be deleted. Unpublish it instead.`);
    }
    await this.prisma.resource.delete({ where: { id } });
    this.audit.log({ action: 'training.resource.delete', adminId, entity: 'Resource', entityId: id, before: { title: existing.title } });
    return { deleted: true };
  }
}
