import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateAssignmentDto, CreateExceptionDto, DecideExceptionDto, UpdateAssignmentDto } from './dto/training.dto';
import { EXCEPTION_STATUS, EXCEPTION_TYPE, branchTarget, parseDueAt } from './training-rules';

/** Who must take which course beyond its audience (assignments), and who is excused or extended (exceptions). */
@Injectable()
export class AssignmentsService {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  async listAssignments(filter: { courseId?: string; agentId?: string; branchCode?: string; activeOnly?: boolean }) {
    const where: Prisma.TrainingAssignmentWhereInput = {};
    if (filter.courseId) where.courseId = filter.courseId;
    if (filter.agentId) where.agentId = filter.agentId;
    if (filter.branchCode) where.branchCode = branchTarget(filter.branchCode.trim());
    if (filter.activeOnly) where.active = true;
    const rows = await this.prisma.trainingAssignment.findMany({
      where,
      orderBy: [{ active: 'desc' }, { createdAt: 'desc' }],
      include: {
        course: { select: { title: true, slug: true } },
        agent: { select: { firstName: true, lastName: true, email: true } },
      },
    });
    return rows.map((r) => ({
      id: r.id,
      courseId: r.courseId,
      courseTitle: r.course.title,
      courseSlug: r.course.slug,
      agentId: r.agentId,
      agentName: r.agent ? `${r.agent.firstName} ${r.agent.lastName}` : null,
      agentEmail: r.agent?.email ?? null,
      branchCode: r.branchCode,
      reason: r.reason,
      note: r.note,
      dueAt: r.dueAt,
      active: r.active,
      assignedBy: r.assignedBy,
      createdAt: r.createdAt,
    }));
  }

  async createAssignment(dto: CreateAssignmentDto, adminId: string) {
    if (!dto.courseId) throw new BadRequestException('A course is required');
    if (!dto.agentId && !dto.branchCode) throw new BadRequestException('Specify an agent or a branch code');
    const reason = dto.reason;
    const course = await this.prisma.course.findUnique({ where: { id: dto.courseId } });
    if (!course) throw new NotFoundException('Course not found');
    if (dto.agentId) {
      const agent = await this.prisma.agentUser.findUnique({ where: { id: dto.agentId }, select: { id: true } });
      if (!agent) throw new NotFoundException('Agent not found');
    }
    const due = parseDueAt(dto.dueAt);
    const assignment = await this.prisma.trainingAssignment.create({
      data: {
        courseId: dto.courseId,
        agentId: dto.agentId || null,
        branchCode: dto.branchCode ? branchTarget(String(dto.branchCode).trim()) : null,
        reason,
        note: dto.note?.trim() || null,
        dueAt: due ?? null,
        assignedBy: adminId,
      },
    });
    this.audit.log({
      action: 'training.assignment.create', adminId, entity: 'Course', entityId: dto.courseId,
      after: { assignmentId: assignment.id, agentId: assignment.agentId, branchCode: assignment.branchCode, reason, dueAt: assignment.dueAt },
    });
    return assignment;
  }

  async updateAssignment(id: string, dto: UpdateAssignmentDto, adminId: string) {
    const existing = await this.prisma.trainingAssignment.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Assignment not found');
    const data: Prisma.TrainingAssignmentUpdateInput = {};
    if (dto.reason !== undefined) data.reason = dto.reason;
    if (dto.note !== undefined) data.note = dto.note?.trim() || null;
    if (dto.active !== undefined) data.active = !!dto.active;
    const due = parseDueAt(dto.dueAt);
    if (due !== undefined) data.dueAt = due;
    const assignment = await this.prisma.trainingAssignment.update({ where: { id }, data });
    this.audit.log({
      action: 'training.assignment.update', adminId, entity: 'Course', entityId: existing.courseId,
      after: { assignmentId: id, ...data },
    });
    return assignment;
  }

  async listExceptions(filter: { courseId?: string; agentId?: string; status?: string }) {
    const where: Prisma.TrainingExceptionWhereInput = {};
    if (filter.courseId) where.courseId = filter.courseId;
    if (filter.agentId) where.agentId = filter.agentId;
    if (filter.status) where.status = filter.status.toUpperCase();
    const rows = await this.prisma.trainingException.findMany({
      where,
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      include: {
        course: { select: { title: true, slug: true } },
        agent: { select: { firstName: true, lastName: true, email: true } },
      },
    });
    const now = new Date();
    return rows.map((r) => ({
      id: r.id,
      courseId: r.courseId,
      courseTitle: r.course.title,
      agentId: r.agentId,
      agentName: r.agent ? `${r.agent.firstName} ${r.agent.lastName}` : null,
      agentEmail: r.agent?.email ?? null,
      branchCode: r.branchCode,
      type: r.type,
      reason: r.reason,
      note: r.note,
      status: r.status,
      expiresAt: r.expiresAt,
      expired: !!r.expiresAt && r.expiresAt < now,
      requestedBy: r.requestedBy,
      decidedBy: r.decidedBy,
      decidedAt: r.decidedAt,
      createdAt: r.createdAt,
    }));
  }

  async createException(dto: CreateExceptionDto, userId: string) {
    if (!dto.courseId) throw new BadRequestException('A course is required');
    if (!dto.agentId && !dto.branchCode) throw new BadRequestException('Specify an agent or a branch code');
    const type = dto.type;
    if (!dto.reason?.trim()) throw new BadRequestException('A reason is required');
    const expiresAt = parseDueAt(dto.expiresAt) ?? null;
    if (type === EXCEPTION_TYPE.EXTENSION && !expiresAt) throw new BadRequestException('An extension requires a new deadline');
    const course = await this.prisma.course.findUnique({ where: { id: dto.courseId }, select: { id: true } });
    if (!course) throw new NotFoundException('Course not found');
    if (dto.agentId) {
      const agent = await this.prisma.agentUser.findUnique({ where: { id: dto.agentId }, select: { id: true } });
      if (!agent) throw new NotFoundException('Agent not found');
    }
    const exception = await this.prisma.trainingException.create({
      data: {
        courseId: dto.courseId,
        agentId: dto.agentId || null,
        branchCode: dto.branchCode ? branchTarget(String(dto.branchCode).trim()) : null,
        type,
        reason: dto.reason.trim(),
        note: dto.note?.trim() || null,
        expiresAt,
        status: EXCEPTION_STATUS.PENDING,
        requestedBy: userId,
      },
    });
    this.audit.log({
      action: 'training.exception.request', adminId: userId, entity: 'Course', entityId: dto.courseId,
      after: { exceptionId: exception.id, type, agentId: exception.agentId, branchCode: exception.branchCode, expiresAt },
    });
    return exception;
  }

  async decideException(id: string, dto: DecideExceptionDto, userId: string) {
    const existing = await this.prisma.trainingException.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Exception not found');
    const status = dto.status;
    const exception = await this.prisma.trainingException.update({
      where: { id },
      data: {
        status,
        decidedBy: userId,
        decidedAt: new Date(),
        ...(dto.note?.trim() ? { note: dto.note.trim() } : {}),
      },
    });
    this.audit.log({
      action: 'training.exception.decide', adminId: userId, entity: 'Course', entityId: existing.courseId,
      after: { exceptionId: id, status },
    });
    return exception;
  }
}
