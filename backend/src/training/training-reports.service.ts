import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { RegionalService } from '../regional/regional.service';
import { ActingAdmin } from '../auth/decorators/current-user.decorator';
import { csvList } from '../common/text.util';
import { buildEvidencePacketPdf } from './evidence';
import { EXCEPTION_STATUS, EXCEPTION_TYPE, branchTarget, excuses, matchesAudience, translationGroupKey } from './training-rules';
import { PUBLISH_STATUS } from '../common/publish-status';

export interface EvidenceFilter {
  courseId?: string;
  branchCode?: string;
  state?: string;
  from?: string;
  to?: string;
  passedOnly?: boolean;
}

/** Read-only views over what learners have done: completions, compliance standing, evidence exports. */
@Injectable()
export class TrainingReportsService {
  constructor(private prisma: PrismaService, private audit: AuditService, private regional: RegionalService) {}

  async completions(filter: { state?: string; branchCode?: string; courseId?: string; passedOnly?: boolean }, admin: ActingAdmin) {
    const where: Prisma.CourseCompletionWhereInput = {};
    if (filter.branchCode) where.branchCode = filter.branchCode;
    if (filter.courseId) where.courseId = filter.courseId;
    if (filter.passedOnly) where.passed = true;
    if (filter.state) where.agentState = { contains: filter.state.toUpperCase() };
    // An officer's office branches take precedence over a requested branch.
    Object.assign(where, await (await this.regional.scopeFor(admin)).branchWhere());
    const rows = await this.prisma.courseCompletion.findMany({
      where, orderBy: { completedAt: 'desc' }, take: 1000,
      include: {
        course: { select: { title: true, slug: true, category: true, passingScore: true } },
        agent: { select: { firstName: true, lastName: true, email: true, role: true, branchCode: true } },
      },
    });
    return rows.map((r) => ({
      id: r.id, completedAt: r.completedAt, score: r.score, passed: r.passed, attempt: r.attempt,
      branchCode: r.branchCode, agentState: r.agentState, course: r.course, agent: r.agent,
    }));
  }

  async reportSummary(admin: ActingAdmin) {
    const courses = await this.prisma.course.findMany({
      where: { status: PUBLISH_STATUS.PUBLISHED },
      select: { id: true, title: true, slug: true, category: true, dueAt: true },
      orderBy: { order: 'asc' },
    });
    const branchWhere = await (await this.regional.scopeFor(admin)).branchWhere();
    const completions = await this.prisma.courseCompletion.findMany({
      where: { passed: true, ...branchWhere },
      select: { courseId: true, agentId: true, branchCode: true, agentState: true },
    });
    const byCourse = new Map<string, Set<string>>();
    const byState = new Map<string, Set<string>>();
    const byBranch = new Map<string, Set<string>>();
    for (const c of completions) {
      if (!byCourse.has(c.courseId)) byCourse.set(c.courseId, new Set());
      byCourse.get(c.courseId)!.add(c.agentId);
      for (const st of csvList(c.agentState)) {
        if (!byState.has(st)) byState.set(st, new Set());
        byState.get(st)!.add(`${c.courseId}:${c.agentId}`);
      }
      if (c.branchCode) {
        if (!byBranch.has(c.branchCode)) byBranch.set(c.branchCode, new Set());
        byBranch.get(c.branchCode)!.add(`${c.courseId}:${c.agentId}`);
      }
    }
    const now = new Date();
    return {
      courses: courses.map((c) => ({
        id: c.id, title: c.title, slug: c.slug, category: c.category,
        dueAt: c.dueAt, overdue: !!c.dueAt && c.dueAt < now,
        passedLearners: byCourse.get(c.id)?.size ?? 0,
      })),
      byState: Array.from(byState.entries()).map(([state, set]) => ({ state, completions: set.size })).sort((a, b) => a.state.localeCompare(b.state)),
      byBranch: Array.from(byBranch.entries()).map(([branchCode, set]) => ({ branchCode, completions: set.size })).sort((a, b) => b.completions - a.completions),
    };
  }

  // Content older than this many days is flagged for review.
  private readonly STALE_DAYS = 365;

  async complianceSummary(admin: ActingAdmin) {
    const now = new Date();
    const branchWhere = await (await this.regional.scopeFor(admin)).branchWhere();

    const courses = await this.prisma.course.findMany({
      where: { status: PUBLISH_STATUS.PUBLISHED },
      select: {
        id: true, title: true, category: true, order: true, translationGroup: true,
        audience: true, targetStates: true, targetBranches: true, requireAck: true, dueAt: true,
      },
      orderBy: { order: 'asc' },
    });

    const agents = await this.prisma.agentUser.findMany({
      where: { active: true, ...branchWhere },
      select: { id: true, branchCode: true },
    });
    const branchCodes = [...new Set(agents.map((a) => a.branchCode).filter(Boolean) as string[])];
    const ddFiles = branchCodes.length
      ? await this.prisma.agentDDFile.findMany({ where: { branchCode: { in: branchCodes } }, select: { branchCode: true, states: true } })
      : [];
    const statesByBranch = new Map(ddFiles.map((f) => [f.branchCode, csvList(f.states)] as const));

    const assignments = await this.prisma.trainingAssignment.findMany({
      where: { active: true }, select: { courseId: true, agentId: true, branchCode: true, dueAt: true },
    });
    const exceptions = await this.prisma.trainingException.findMany({
      where: { status: EXCEPTION_STATUS.APPROVED }, select: { courseId: true, agentId: true, branchCode: true, type: true, expiresAt: true },
    });
    const completions = await this.prisma.courseCompletion.findMany({
      where: { passed: true }, select: { courseId: true, agentId: true },
    });
    const passedByCourse = new Map<string, Set<string>>();
    for (const c of completions) {
      if (!passedByCourse.has(c.courseId)) passedByCourse.set(c.courseId, new Set());
      passedByCourse.get(c.courseId)!.add(c.agentId);
    }

    // Latest version per course (for staleness + acknowledgment counts).
    const versions = await this.prisma.courseVersion.findMany({ select: { id: true, courseId: true, version: true, effectiveAt: true } });
    const latestByCourse = new Map<string, { id: string; effectiveAt: Date; version: number }>();
    for (const v of versions) {
      const cur = latestByCourse.get(v.courseId);
      if (!cur || v.version > cur.version) latestByCourse.set(v.courseId, { id: v.id, effectiveAt: v.effectiveAt, version: v.version });
    }
    const latestVersionIds = [...latestByCourse.values()].map((v) => v.id);
    const acks = latestVersionIds.length
      ? await this.prisma.policyAcknowledgment.findMany({ where: { courseVersionId: { in: latestVersionIds } }, select: { agentId: true, courseVersionId: true } })
      : [];
    const ackAgentsByCourse = new Map<string, Set<string>>();
    const courseByVersion = new Map([...latestByCourse.entries()].map(([cid, v]) => [v.id, cid] as const));
    for (const a of acks) {
      const cid = courseByVersion.get(a.courseVersionId);
      if (!cid) continue;
      if (!ackAgentsByCourse.has(cid)) ackAgentsByCourse.set(cid, new Set());
      ackAgentsByCourse.get(cid)!.add(a.agentId);
    }

    // Group translations so an agent is counted once per logical course.
    const groups = new Map<string, typeof courses>();
    for (const c of courses) {
      const key = translationGroupKey(c);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(c);
    }

    const staleCutoff = new Date(now.getTime() - this.STALE_DAYS * 86_400_000);
    let totRequired = 0, totCompleted = 0, totOverdue = 0, totExcused = 0;

    const courseRows = Array.from(groups.values()).map((variants) => {
      const variantIds = new Set(variants.map((v) => v.id));
      const groupAssigns = assignments.filter((a) => variantIds.has(a.courseId));
      const groupExceptions = exceptions.filter((e) => variantIds.has(e.courseId) && (!e.expiresAt || e.expiresAt > now));
      const due0 = variants.map((v) => v.dueAt).find(Boolean) ?? null;
      const requireAck = variants.some((v) => v.requireAck);
      const passedAgents = new Set<string>();
      const ackAgents = new Set<string>();
      for (const v of variants) {
        passedByCourse.get(v.id)?.forEach((id) => passedAgents.add(id));
        ackAgentsByCourse.get(v.id)?.forEach((id) => ackAgents.add(id));
      }
      // Newest version effective date across the group → staleness.
      const effectiveAt = variants
        .map((v) => latestByCourse.get(v.id)?.effectiveAt)
        .filter(Boolean)
        .sort((a, b) => (b as Date).getTime() - (a as Date).getTime())[0] as Date | undefined;

      let required = 0, completed = 0, overdue = 0, acknowledged = 0, excused = 0;
      for (const agent of agents) {
        const states = agent.branchCode ? statesByBranch.get(agent.branchCode) ?? [] : [];
        const agentBranch = agent.branchCode ? branchTarget(agent.branchCode) : null;
        const audienceMatch = variants.some((v) => matchesAudience(v, agent.branchCode, states));
        const assign = groupAssigns.find((a) => a.agentId === agent.id || (!!a.branchCode && a.branchCode === agentBranch));
        if (!audienceMatch && !assign) continue;
        // Approved exception: waiver/equivalency excuses (out of the denominator); extension moves the deadline.
        const exc = groupExceptions.find((e) => e.agentId === agent.id || (!!e.branchCode && e.branchCode === agentBranch));
        if (exc && excuses(exc)) { excused++; continue; }
        required++;
        if (requireAck && ackAgents.has(agent.id)) acknowledged++;
        if (passedAgents.has(agent.id)) { completed++; continue; }
        const due = exc?.type === EXCEPTION_TYPE.EXTENSION ? exc.expiresAt ?? assign?.dueAt ?? due0 : assign?.dueAt ?? due0;
        if (due && due < now) overdue++;
      }
      totRequired += required; totCompleted += completed; totOverdue += overdue; totExcused += excused;
      const head = variants[0];
      return {
        id: head.translationGroup || head.id,
        courseId: head.id,
        title: head.title,
        category: head.category,
        requireAck,
        dueAt: due0,
        requiredCount: required,
        completedCount: completed,
        completionPct: required ? Math.round((completed / required) * 100) : 0,
        overdueCount: overdue,
        excusedCount: excused,
        ackCount: requireAck ? acknowledged : null,
        ackPct: requireAck && required ? Math.round((acknowledged / required) * 100) : null,
        versionEffectiveAt: effectiveAt ?? null,
        stale: !!effectiveAt && effectiveAt < staleCutoff,
      };
    });

    return {
      generatedAt: now,
      totals: {
        courses: courseRows.length,
        required: totRequired,
        completed: totCompleted,
        overdue: totOverdue,
        excused: totExcused,
        completionPct: totRequired ? Math.round((totCompleted / totRequired) * 100) : 0,
        staleCourses: courseRows.filter((c) => c.stale).length,
      },
      courses: courseRows,
    };
  }

  private async evidenceRows(
    filter: EvidenceFilter,
    admin: ActingAdmin,
  ) {
    const where: Prisma.CourseCompletionWhereInput = {};
    if (filter.courseId) where.courseId = filter.courseId;
    if (filter.branchCode) where.branchCode = filter.branchCode.toUpperCase();
    if (filter.state) where.agentState = { contains: filter.state.toUpperCase() };
    if (filter.passedOnly) where.passed = true;
    if (filter.from || filter.to) {
      const completedAt: Prisma.DateTimeFilter = {};
      if (filter.from) completedAt.gte = new Date(filter.from);
      if (filter.to) { const d = new Date(filter.to); d.setHours(23, 59, 59, 999); completedAt.lte = d; }
      where.completedAt = completedAt;
    }
    Object.assign(where, await (await this.regional.scopeFor(admin)).branchWhere());

    const rows = await this.prisma.courseCompletion.findMany({
      where, orderBy: { completedAt: 'desc' }, take: 5000,
      include: {
        course: { select: { id: true, title: true, category: true } },
        agent: { select: { firstName: true, lastName: true, email: true } },
      },
    });

    const courseIds = [...new Set(rows.map((r) => r.courseId))];
    const versions = courseIds.length
      ? await this.prisma.courseVersion.findMany({ where: { courseId: { in: courseIds } }, select: { id: true, courseId: true, version: true } })
      : [];
    const latestByCourse = new Map<string, string>();
    const maxVer = new Map<string, number>();
    for (const v of versions) {
      if ((maxVer.get(v.courseId) ?? -1) < v.version) { maxVer.set(v.courseId, v.version); latestByCourse.set(v.courseId, v.id); }
    }
    const latestVersionIds = [...latestByCourse.values()];
    const acks = latestVersionIds.length
      ? await this.prisma.policyAcknowledgment.findMany({ where: { courseVersionId: { in: latestVersionIds } }, select: { agentId: true, courseVersionId: true, acknowledgedAt: true } })
      : [];
    const ackMap = new Map(acks.map((a) => [`${a.agentId}:${a.courseVersionId}`, a.acknowledgedAt] as const));

    return rows.map((r) => ({
      learnerName: `${r.agent.firstName} ${r.agent.lastName}`,
      email: r.agent.email,
      courseTitle: r.course.title,
      category: r.course.category,
      score: r.score,
      passed: r.passed,
      attempt: r.attempt,
      branchCode: r.branchCode,
      agentState: r.agentState,
      completedAt: r.completedAt,
      acknowledgedAt: ackMap.get(`${r.agentId}:${latestByCourse.get(r.courseId) ?? ''}`) ?? null,
    }));
  }

  private toCsv(headers: string[], rows: (string | number | null)[][]): string {
    const esc = (v: string | number | null) => {
      const s = v == null ? '' : String(v);
      return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    return [headers, ...rows].map((r) => r.map(esc).join(',')).join('\r\n');
  }

  async evidenceCsv(filter: EvidenceFilter, admin: ActingAdmin): Promise<{ csv: string; filename: string }> {
    const rows = await this.evidenceRows(filter, admin);
    const headers = ['Learner', 'Email', 'Course', 'Category', 'Score', 'Result', 'Attempt', 'Branch', 'State', 'Completed', 'Acknowledged'];
    const body = rows.map((r) => [
      r.learnerName, r.email, r.courseTitle, r.category, r.score, r.passed ? 'PASS' : 'FAIL',
      r.attempt, r.branchCode, r.agentState, r.completedAt.toISOString(), r.acknowledgedAt ? r.acknowledgedAt.toISOString() : '',
    ]);
    return { csv: this.toCsv(headers, body), filename: `training-evidence-${new Date().toISOString().slice(0, 10)}.csv` };
  }

  async evidencePdf(filter: EvidenceFilter, generatedBy: string, admin: ActingAdmin): Promise<{ pdf: Buffer; filename: string }> {
    const rows = await this.evidenceRows(filter, admin);
    const courseTitle = filter.courseId
      ? (await this.prisma.course.findUnique({ where: { id: filter.courseId }, select: { title: true } }))?.title ?? filter.courseId
      : 'All courses';
    const range = `${filter.from ?? 'start'} → ${filter.to ?? 'today'}`;
    const filterSummary = `Course: ${courseTitle} · Branch: ${filter.branchCode ?? 'All'} · State: ${filter.state ?? 'All'} · ${range}`;
    const pdf = await buildEvidencePacketPdf({ generatedAt: new Date(), generatedBy, filterSummary, rows });
    this.audit.log({ action: 'training.evidence.export', adminId: admin.id, entity: 'Course', entityId: filter.courseId ?? 'all', after: { records: rows.length, filterSummary } });
    return { pdf, filename: `training-evidence-${new Date().toISOString().slice(0, 10)}.pdf` };
  }
}
