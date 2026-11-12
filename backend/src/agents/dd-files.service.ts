import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { AgentAccountsService } from '../agent-accounts/agent-accounts.service';
import { RegionalService } from '../regional/regional.service';
import { DD_CATALOG, DD_DOC_STATUS, DD_STAGE, DDStage, allowedNextStages, docPolicy } from './dd-catalog';
import { assertPlausibleDate, currentDocStatus, effectiveDueDate, summarizeDocStatuses } from './dd-status.util';
import { buildDdFilePdf, type DdFileDocRow } from './dd-file-pdf';
import { buildAgentApplicationPdf } from './application-pdf';
import { CreateDDFileDto, SetStageDto, RecordReviewDto } from './dto/dd.dto';
import { ActingAdmin } from '../auth/decorators/current-user.decorator';
import { displayName, slug } from '../common/text.util';
import { BrandAssets } from '../common/brand-assets.service';
import { ENTITY_TYPE, applicantAddress, applicantDisplayName, applicantEntityType } from './applicant.util';

const APPLICATION_SELECT = {
  id: true,
  applicantType: true,
  firstName: true,
  lastName: true,
  company: true,
  businessStreet: true,
  businessCountry: true,
  businessState: true,
  businessCity: true,
  businessZip: true,
  businessPhone: true,
  email: true,
  howFound: true,
  howFoundOther: true,
  businessType: true,
  businessTypeOther: true,
  productsOffered: true,
  currentlyProvides: true,
  currentProvider: true,
  currentProviderOther: true,
  providedPast: true,
  pastProvider: true,
  pastProviderOther: true,
  declinedBefore: true,
  declinedExplain: true,
  preferredLanguage: true,
  preferredLanguageOther: true,
  monthlyVolume: true,
  anticipatedDollarVolume: true,
  totalLocations: true,
  comments: true,
  signatureName: true,
  signatureTitle: true,
  signatureConsent: true,
  signatureConsentText: true,
  signatureClientTimestamp: true,
  signatureAcceptedAt: true,
  signatureIp: true,
  signatureUserAgent: true,
  status: true,
  createdAt: true,
  updatedAt: true,
} as const;

// Slim variant for list views: the DD register and active-branch list only
// render the applicant's name, contact, address, status and date - shipping
// the full 30-field application (questionnaire + signature block) for every
// row makes those endpoints needlessly heavy. The detail view keeps the full
// APPLICATION_SELECT.
const APPLICATION_LIST_SELECT = {
  id: true,
  firstName: true,
  lastName: true,
  company: true,
  email: true,
  businessPhone: true,
  businessStreet: true,
  businessCity: true,
  businessState: true,
  businessZip: true,
  businessCountry: true,
  status: true,
  createdAt: true,
} as const;

/**
 * The due-diligence file itself: opening one (optionally from an approved
 * application) with the catalog seeded, reading and exporting it, and moving it
 * through its lifecycle - branch code, stage, and the periodic review. Every
 * mutation is written to the audit log.
 */
@Injectable()
export class DdFilesService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
    private accounts: AgentAccountsService,
    private regional: RegionalService,
    private brand: BrandAssets,
  ) {}

  /** Creates a DD file and seeds the catalog. Business-only docs become NA for individuals. */
  async createFile(dto: CreateDDFileDto, adminId: string) {
    let entityType: string = dto.entityType ?? ENTITY_TYPE.BUSINESS;
    let agentName = dto.agentName;
    let states = dto.states ?? null;
    let sourceApplication: {
      applicantType: string;
      firstName: string;
      lastName: string;
      company: string | null;
      businessState: string | null;
      monthlyVolume: string | null;
      totalLocations: string | null;
    } | null = null;

    if (dto.applicationId) {
      const app = await this.prisma.agentApplication.findUnique({
        where: { id: dto.applicationId },
        select: {
          applicantType: true,
          firstName: true,
          lastName: true,
          company: true,
          businessState: true,
          monthlyVolume: true,
          totalLocations: true,
        },
      });
      if (!app) throw new NotFoundException('Application not found');
      sourceApplication = app;
      entityType = applicantEntityType(app);
      agentName = applicantDisplayName(app);
      states = app.businessState ?? states;
      const existing = await this.prisma.agentDDFile.findUnique({ where: { applicationId: dto.applicationId } });
      if (existing) throw new BadRequestException('A DD file already exists for this application');
    }

    const hasCapturedVolume = !!sourceApplication?.monthlyVolume || !!sourceApplication?.totalLocations;

    // Auto-assign the regional office that covers the agent's (first) state.
    const firstState = (states ?? '').split(',')[0]?.trim() || null;
    const office = await this.regional.officeForState(firstState);

    const file = await this.prisma.agentDDFile.create({
      data: {
        applicationId: dto.applicationId ?? null,
        agentName,
        entityType,
        states,
        regionalOfficeId: office?.id ?? null,
        regionalOffice: dto.regionalOffice ?? (office ? `${office.name} (${office.code})` : null),
        // Step 2 (DD) is only reachable once step 1 (the application) is in hand.
        // Files opened from an application begin collecting documents; files
        // created manually start at the application step and must progress.
        stage: dto.applicationId ? DD_STAGE.DD_IN_PROGRESS : DD_STAGE.APPLICATION,
        documents: {
          create: DD_CATALOG.map((item) => {
            const applicable = !(item.businessOnly && entityType === ENTITY_TYPE.INDIVIDUAL);
            const capturedFromApplication = dto.applicationId && item.code === 'r0';
            const capturedVolume = dto.applicationId && item.code === 'r11' && hasCapturedVolume;
            return {
              code: item.code,
              section: item.section,
              label: item.label,
              present: !!(applicable && (capturedFromApplication || capturedVolume)),
              status: !applicable ? DD_DOC_STATUS.NA : capturedFromApplication || capturedVolume ? DD_DOC_STATUS.OK : DD_DOC_STATUS.MISSING,
              notes: capturedFromApplication
                ? 'Captured from public Become an Agent application.'
                : capturedVolume
                  ? 'Anticipated volume captured in public application.'
                  : null,
            };
          }),
        },
      },
      include: { documents: true },
    });

    this.audit.log({
      action: 'agent.dd.file.create',
      adminId,
      entity: 'AgentDDFile',
      entityId: file.id,
      after: { agentName: file.agentName, entityType, applicationId: dto.applicationId ?? null },
    });
    return file;
  }

  /**
   * Convenience used when an application is approved: create the DD file from the
   * application's own data if one doesn't already exist. Returns the file or null
   * if it already existed (idempotent).
   */
  async ensureFileForApplication(applicationId: string, adminId: string) {
    const existing = await this.prisma.agentDDFile.findUnique({ where: { applicationId } });
    if (existing) return null;
    const app = await this.prisma.agentApplication.findUnique({ where: { id: applicationId } });
    if (!app) return null;
    try {
      // createFile derives the entity type and states from the application itself.
      return await this.createFile({ applicationId, agentName: applicantDisplayName(app) }, adminId);
    } catch (err) {
      // Two admins approving concurrently can both pass the existence check;
      // the second create hits the unique applicationId constraint. That is
      // the idempotent case, not an error.
      if ((err as { code?: string }).code === 'P2002') return null;
      throw err;
    }
  }

  async list(stage: string | undefined, admin: ActingAdmin) {
    const scope = await this.regional.scopeFor(admin);
    const where: Prisma.AgentDDFileWhereInput = { archivedAt: null, ...scope.officeWhere() };
    if (stage) where.stage = stage;
    const files = await this.prisma.agentDDFile.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      include: {
        documents: { select: { status: true } },
        application: { select: APPLICATION_LIST_SELECT },
      },
    });
    // Attach a compliance summary per file (counts by status).
    return files.map((f) => {
      const { documents, ...rest } = f;
      const { counts, compliant } = summarizeDocStatuses(documents);
      return { ...rest, summary: counts, compliant };
    });
  }

  /**
   * Active agent register: every branch that is live (ACTIVE) or on hold
   * (SUSPENDED) with its assigned branch code, each joined to the portal users
   * (principals + tellers) provisioned under that code. Surfaces ongoing review
   * dates so active agents get revisited.
   */
  async listActiveBranches() {
    const files = await this.prisma.agentDDFile.findMany({
      where: { stage: { in: [DD_STAGE.ACTIVE, DD_STAGE.SUSPENDED] }, branchCode: { not: null }, archivedAt: null },
      orderBy: [{ stage: 'asc' }, { nextReviewDueAt: 'asc' }],
      include: { documents: { select: { status: true } }, application: { select: APPLICATION_LIST_SELECT } },
    });
    const codes = files.map((f) => f.branchCode!).filter(Boolean);
    const users = codes.length
      ? await this.prisma.agentUser.findMany({
          where: { branchCode: { in: codes } },
          select: {
            id: true, firstName: true, lastName: true, email: true, phone: true,
            role: true, status: true, active: true, branchCode: true, lastLoginAt: true, createdAt: true,
          },
          orderBy: [{ role: 'asc' }, { createdAt: 'asc' }],
        })
      : [];
    const byCode = new Map<string, typeof users>();
    for (const u of users) {
      if (!u.branchCode) continue;
      if (!byCode.has(u.branchCode)) byCode.set(u.branchCode, []);
      byCode.get(u.branchCode)!.push(u);
    }
    const now = Date.now();
    return files.map((f) => {
      const { documents, ...rest } = f;
      const { counts, compliant } = summarizeDocStatuses(documents);
      const reviewDue = !!f.nextReviewDueAt && new Date(f.nextReviewDueAt).getTime() <= now;
      return {
        ...rest,
        summary: counts,
        compliant,
        reviewDue,
        users: byCode.get(f.branchCode!) ?? [],
      };
    });
  }

  /** The file as a given admin may see it; a regional officer only within their office. */
  async get(id: string, admin: ActingAdmin) {
    const [file, scope] = await Promise.all([this.detail(id), this.regional.scopeFor(admin)]);
    if (!scope.allows(file.regionalOfficeId)) throw new NotFoundException('DD file not found');
    return file;
  }

  private async detail(id: string) {
    const file = await this.prisma.agentDDFile.findUnique({
      where: { id },
      include: {
        documents: { orderBy: { code: 'asc' } },
        application: { select: APPLICATION_SELECT },
        signatures: { orderBy: { createdAt: 'asc' } },
      },
    });
    if (!file) throw new NotFoundException('DD file not found');
    // Enrich each document with its catalog date policy + computed due date so
    // the UI can label the date as received/expiry and show the recheck date.
    const documents = file.documents.map((d) => {
      const { item, dateBasis, recheckMonths } = docPolicy(d.code, file.riskRating);
      return {
        ...d,
        dateBasis,
        recheckMonths: recheckMonths ?? null,
        critical: item?.critical ?? false,
        dueDate: effectiveDueDate(dateBasis, recheckMonths, d.expiry),
      };
    });
    // Operating-critical documents that have lapsed or are missing - surfaced
    // prominently so a lapsed license/ID/screening stands out from an
    // administrative item (most urgent once the agent is ACTIVE).
    const criticalIssues = documents
      .filter((d) => d.critical && (d.status === DD_DOC_STATUS.EXPIRED || d.status === DD_DOC_STATUS.MISSING || d.status === DD_DOC_STATUS.EXPIRING))
      .map((d) => ({ code: d.code, label: docPolicy(d.code).item?.label ?? d.code, status: d.status }));
    // Lifecycle hints drive the guided pipeline UI: which stages are reachable
    // next and what (if anything) still blocks activation.
    const blockers = this.getActivationBlockers(file);
    const lifecycle = {
      allowedStages: allowedNextStages(file.stage),
      blockers,
      readyForActivation: blockers.length === 0,
    };
    return { ...file, documents, criticalIssues, lifecycle };
  }

  // Professional one-page PDF of the agent's application form (no IP / user-agent).
  async exportApplicationPdf(id: string, admin: ActingAdmin): Promise<{ pdf: Buffer; filename: string }> {
    const file = await this.get(id, admin);
    const app = file.application;
    if (!app) throw new BadRequestException('No application is linked to this DD file');
    const pdf = await buildAgentApplicationPdf(app, await this.brand.load());
    this.audit.log({ action: 'agent.application.export', adminId: admin.id, entity: 'AgentApplication', entityId: app.id });
    return { pdf, filename: `application-${slug(file.agentName) || 'agent'}.pdf` };
  }

  // Branded, regulator-presentable PDF of the whole DD file.
  async exportFilePdf(id: string, generatedBy: string, admin: ActingAdmin): Promise<{ pdf: Buffer; filename: string }> {
    const file = await this.get(id, admin);
    const app = file.application;
    const documents: DdFileDocRow[] = file.documents.map((d) => {
      const { item: cat, dateBasis, recheckMonths } = docPolicy(d.code, file.riskRating);
      return {
        section: (cat?.section ?? 'DOCUMENTATION') as DdFileDocRow['section'],
        label: cat?.label ?? d.code,
        status: d.status as DdFileDocRow['status'],
        present: d.present,
        expiry: d.expiry ?? null,
        dueDate: effectiveDueDate(dateBasis, recheckMonths, d.expiry),
        dateBasis,
      };
    });
    const address = app ? applicantAddress(app) : null;

    const pdf = await buildDdFilePdf(
      {
        generatedAt: new Date(),
        generatedBy,
        agentName: file.agentName,
        entityType: file.entityType,
        branchCode: file.branchCode,
        states: file.states,
        stage: file.stage,
        riskRating: file.riskRating,
        onboardedAt: file.onboardedAt,
        lastReviewedAt: file.lastReviewedAt,
        reviewedBy: file.reviewedBy,
        nextReviewDueAt: file.nextReviewDueAt,
        business: { company: app?.company ?? null, address, email: app?.email ?? null, phone: app?.businessPhone ?? null },
        documents,
      },
      await this.brand.load(),
    );
    this.audit.log({ action: 'agent.dd.file.export', adminId: admin.id, entity: 'AgentDDFile', entityId: id, after: { records: documents.length } });
    return { pdf, filename: `dd-checklist-${slug(file.agentName) || 'agent'}.pdf` };
  }

  /** Cross-file dashboard of documents needing attention + reviews due. */
  async attentionDashboard() {
    const [expiring, expired, missing, reviewsDue] = await Promise.all([
      this.prisma.agentDocument.count({ where: { status: DD_DOC_STATUS.EXPIRING } }),
      this.prisma.agentDocument.count({ where: { status: DD_DOC_STATUS.EXPIRED } }),
      this.prisma.agentDocument.count({ where: { status: DD_DOC_STATUS.MISSING } }),
      this.prisma.agentDDFile.count({
        where: { nextReviewDueAt: { lte: new Date() }, stage: { in: [DD_STAGE.ACTIVE, DD_STAGE.DD_IN_PROGRESS] } },
      }),
    ]);
    return { expiring, expired, missing, reviewsDue };
  }

  // The onboarding pipeline is strictly ordered: a file cannot reach a later
  // step without completing the earlier ones (you can't get to step 2 - DD - or
  // beyond without going through the application/review step first). Backward
  // moves, suspension, and termination remain available.
  private assertStageTransition(from: string, to: DDStage) {
    if (from === to) return;
    if (from === DD_STAGE.TERMINATED) {
      throw new BadRequestException('A terminated file cannot be reopened - create a new file');
    }
    if (!allowedNextStages(from).includes(to)) {
      throw new BadRequestException(`Cannot move from ${from} to ${to}`);
    }
  }

  /** Manually assign the agent's permanent 6-char branch code (unique system-wide). */
  async setBranchCode(id: string, branchCode: string, adminId: string) {
    const file = await this.prisma.agentDDFile.findUnique({ where: { id } });
    if (!file) throw new NotFoundException('DD file not found');
    const clash = await this.prisma.agentDDFile.findUnique({ where: { branchCode } });
    if (clash && clash.id !== id) throw new BadRequestException(`Branch code ${branchCode} is already assigned to ${clash.agentName}`);
    const updated = await this.prisma.agentDDFile.update({ where: { id }, data: { branchCode } });
    this.audit.log({ action: 'agent.dd.branch_code.set', adminId, entity: 'AgentDDFile', entityId: id, before: { branchCode: file.branchCode }, after: { branchCode } });
    return updated;
  }

  /**
   * Activation side effect: issue a portal login for the principal named on
   * the linked application.
   */
  private async provisionPortalAccount(file: { id: string; branchCode: string | null; applicationId: string | null }, adminId: string) {
    if (!file.applicationId || !file.branchCode) return;
    const app = await this.prisma.agentApplication.findUnique({
      where: { id: file.applicationId },
      select: { email: true, firstName: true, lastName: true, businessPhone: true },
    });
    if (!app?.email) return;

    const { user, created } = await this.accounts.provision({
      email: app.email,
      firstName: app.firstName,
      lastName: app.lastName,
      phone: app.businessPhone,
      branchCode: file.branchCode,
      role: 'PRINCIPAL',
      existingAccountTakesRole: false,
    });
    this.audit.log({
      action: created ? 'agent.portal.provisioned' : 'agent.portal.relinked',
      adminId,
      entity: 'AgentUser',
      entityId: user.id,
      after: { branchCode: file.branchCode },
    });
  }

  async setStage(id: string, dto: SetStageDto, adminId: string) {
    const file = await this.prisma.agentDDFile.findUnique({
      where: { id },
      include: { documents: true },
    });
    if (!file) throw new NotFoundException('DD file not found');

    this.assertStageTransition(file.stage, dto.stage);

    if (dto.stage === DD_STAGE.ACTIVE) {
      const blockers = this.getActivationBlockers(file);
      if (blockers.length > 0) {
        throw new BadRequestException(`Cannot activate DD file: ${blockers.join('; ')}`);
      }
    }

    const data: { stage: string; onboardedAt?: Date } = { stage: dto.stage };
    // Stamp the onboarded date the first time the file goes ACTIVE.
    if (dto.stage === DD_STAGE.ACTIVE && !file.onboardedAt) data.onboardedAt = new Date();
    const updated = await this.prisma.agentDDFile.update({ where: { id }, data });

    // Lifecycle side effects: ACTIVE issues portal credentials for the branch;
    // SUSPENDED/TERMINATED cuts portal access for everyone on the branch.
    if (dto.stage === DD_STAGE.ACTIVE) {
      await this.provisionPortalAccount(updated, adminId);
    } else if ((dto.stage === DD_STAGE.SUSPENDED || dto.stage === DD_STAGE.TERMINATED) && updated.branchCode) {
      await this.accounts.deactivateBranch(updated.branchCode);
    }
    this.audit.log({
      action: 'agent.dd.stage.change',
      adminId,
      entity: 'AgentDDFile',
      entityId: id,
      before: { stage: file.stage },
      after: { stage: dto.stage },
    });
    return updated;
  }

  private getActivationBlockers(file: {
    riskRating: string | null;
    branchCode: string | null;
    lastReviewedAt: Date | null;
    reviewedBy: string | null;
    documents: Array<{
      code: string;
      label: string;
      present: boolean;
      expiry: Date | null;
      status: string;
    }>;
  }): string[] {
    const blockers: string[] = [];

    if (!file.riskRating) blockers.push('risk rating is required');
    if (!file.branchCode) blockers.push('branch code must be assigned');
    if (!file.lastReviewedAt || !file.reviewedBy) blockers.push('compliance review must be recorded');

    const incompleteDocs = file.documents
      .filter((doc) => {
        if (doc.status === DD_DOC_STATUS.NA) return false;
        // Ongoing due diligence starts after activation, so it cannot block it.
        if (docPolicy(doc.code).item?.section === 'ONGOING') return false;
        return currentDocStatus(doc, file.riskRating) !== DD_DOC_STATUS.OK;
      })
      .map((doc) => doc.label);

    if (incompleteDocs.length > 0) {
      blockers.push(`required onboarding documents incomplete: ${incompleteDocs.join(', ')}`);
    }

    return blockers;
  }

  async recordReview(id: string, dto: RecordReviewDto, adminId: string) {
    const file = await this.prisma.agentDDFile.findUnique({ where: { id } });
    if (!file) throw new NotFoundException('DD file not found');
    // Reviewer is the signed-in admin (tamper-proof), date is stamped now.
    const admin = await this.prisma.adminUser.findUnique({ where: { id: adminId }, select: { name: true, email: true } });
    const reviewedBy = displayName(admin) || dto.reviewedBy || 'Unknown';
    let nextReviewDueAt = file.nextReviewDueAt;
    if (dto.nextReviewDueAt) {
      const d = new Date(dto.nextReviewDueAt);
      assertPlausibleDate(d, 'next-review date');
      nextReviewDueAt = d;
    }
    const updated = await this.prisma.agentDDFile.update({
      where: { id },
      data: { lastReviewedAt: new Date(), reviewedBy, nextReviewDueAt },
    });
    this.audit.log({
      action: 'agent.dd.review.record',
      adminId,
      entity: 'AgentDDFile',
      entityId: id,
      after: { reviewedBy, nextReviewDueAt: updated.nextReviewDueAt },
    });
    return updated;
  }
}
