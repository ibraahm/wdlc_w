import { BadRequestException, Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import ExcelJS from 'exceljs';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { DDService } from './dd.service';
import { CreateApplicationDto, SendDocuSignDto, UpdateApplicantDto } from './dto/application.dto';
import { MailService } from '../common/mail.service';
import { RegionalService } from '../regional/regional.service';
import { DocuSignService } from '../docusign/docusign.service';
import { buildAgentApplicationPdf } from './application-pdf';

const APPLICATION_STATUSES = ['NEW', 'REVIEWING', 'APPROVED', 'REJECTED'] as const;

@Injectable()
export class ApplicationsService {
  private readonly logger = new Logger(ApplicationsService.name);

  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
    private dd: DDService,
    private mail: MailService,
    private regional: RegionalService,
    private docusign: DocuSignService,
  ) {}

  async create(dto: CreateApplicationDto, ctx?: { ip?: string; userAgent?: string }) {
    if (dto.currentlyProvides && !dto.currentProvider?.trim()) {
      throw new BadRequestException('Current money transfer company name is required.');
    }
    if (dto.providedPast && !dto.pastProvider?.trim()) {
      throw new BadRequestException('Previous money transfer company name is required.');
    }
    if (!dto.signatureConsent || !dto.signatureName?.trim()) {
      throw new BadRequestException('Electronic signature is required.');
    }

    const app = await this.prisma.agentApplication.create({
      data: {
        applicantType: dto.applicantType ?? 'BUSINESS',
        firstName: dto.firstName,
        lastName: dto.lastName,
        company: dto.company ?? null,
        businessStreet: dto.businessStreet,
        businessCountry: dto.businessCountry,
        businessState: dto.businessState ?? null,
        businessCity: dto.businessCity,
        businessZip: dto.businessZip,
        businessPhone: dto.businessPhone,
        email: dto.email,
        howFound: dto.howFound ?? null,
        howFoundOther: dto.howFoundOther ?? null,
        businessType: dto.businessType ?? null,
        businessTypeOther: dto.businessTypeOther ?? null,
        productsOffered: dto.productsOffered ?? null,
        currentlyProvides: dto.currentlyProvides ?? false,
        currentProvider: dto.currentProvider ?? null,
        currentProviderOther: dto.currentProviderOther ?? null,
        providedPast: dto.providedPast ?? false,
        pastProvider: dto.pastProvider ?? null,
        pastProviderOther: dto.pastProviderOther ?? null,
        declinedBefore: dto.declinedBefore ?? false,
        declinedExplain: dto.declinedExplain ?? null,
        preferredLanguage: dto.preferredLanguage ?? null,
        preferredLanguageOther: dto.preferredLanguageOther ?? null,
        monthlyVolume: dto.monthlyVolume ?? null,
        anticipatedDollarVolume: dto.anticipatedDollarVolume ?? null,
        totalLocations: dto.totalLocations ?? null,
        comments: dto.comments ?? null,
        signatureName: dto.signatureName.trim(),
        signatureTitle: dto.signatureTitle?.trim() || null,
        signatureConsent: dto.signatureConsent,
        signatureConsentText: dto.signatureConsentText,
        signatureClientTimestamp: dto.signatureClientTimestamp ? new Date(dto.signatureClientTimestamp) : null,
        signatureAcceptedAt: new Date(),
        signatureIp: ctx?.ip ?? null,
        // Prefer the browser-reported user-agent so the signature record is the
        // real browser, not the server-to-server hop ("node").
        signatureUserAgent: dto.signatureUserAgent?.trim() || ctx?.userAgent || null,
        ip: ctx?.ip ?? null,
        userAgent: dto.signatureUserAgent?.trim() || ctx?.userAgent || null,
      },
    });

    try {
      const pdf = await buildAgentApplicationPdf(app);
      await this.mail.sendAgentApplicationNotification({
        applicationId: app.id,
        applicantName: `${app.firstName} ${app.lastName}`.trim(),
        businessName: app.company,
        email: app.email,
        phone: app.businessPhone,
        pdf,
      });
    } catch (err) {
      this.logger.error(
        `agent application notification failed: id=${app.id} message=${err instanceof Error ? err.message : String(err)}`,
      );
    }

    return { ok: true, id: app.id };
  }

  async listAll(status?: string, adminId?: string, role?: string, archived = false) {
    if (status && !APPLICATION_STATUSES.includes(status as (typeof APPLICATION_STATUSES)[number])) {
      throw new BadRequestException('Invalid application status');
    }

    const scope = adminId ? await this.regional.scopeForAdmin(adminId, role) : null;
    const where: any = {};
    if (status) where.status = status;
    if (scope) where.businessState = scope.states.length ? { in: scope.states } : '__none__';
    // Active queue hides archived records; the archived view shows only them.
    where.archivedAt = archived ? { not: null } : null;

    return this.prisma.agentApplication.findMany({
      where,
      include: {
        ddFile: {
          select: {
            id: true,
            stage: true,
            riskRating: true,
            updatedAt: true,
            archivedAt: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Archive (and reversibly hide) an application and any linked DD file. Keeps
  // the full record + audit trail - the compliance-safe alternative to delete.
  async archive(id: string, adminId?: string) {
    const existing = await this.prisma.agentApplication.findUnique({
      where: { id },
      include: { ddFile: { select: { id: true } } },
    });
    if (!existing) throw new NotFoundException('Application not found');
    if (existing.archivedAt) return { ok: true };

    const now = new Date();
    await this.prisma.agentApplication.update({
      where: { id },
      data: { archivedAt: now, archivedBy: adminId ?? null },
    });
    if (existing.ddFile) {
      await this.prisma.agentDDFile.update({
        where: { id: existing.ddFile.id },
        data: { archivedAt: now, archivedBy: adminId ?? null },
      });
    }
    await this.audit.log({
      action: 'agent.application.archive',
      adminId,
      entity: 'AgentApplication',
      entityId: id,
      after: { archivedAt: now, ddFileArchived: !!existing.ddFile },
    });
    return { ok: true };
  }

  async unarchive(id: string, adminId?: string) {
    const existing = await this.prisma.agentApplication.findUnique({
      where: { id },
      include: { ddFile: { select: { id: true } } },
    });
    if (!existing) throw new NotFoundException('Application not found');

    await this.prisma.agentApplication.update({
      where: { id },
      data: { archivedAt: null, archivedBy: null },
    });
    if (existing.ddFile) {
      await this.prisma.agentDDFile.update({
        where: { id: existing.ddFile.id },
        data: { archivedAt: null, archivedBy: null },
      });
    }
    await this.audit.log({
      action: 'agent.application.unarchive',
      adminId,
      entity: 'AgentApplication',
      entityId: id,
    });
    return { ok: true };
  }

  // Hard delete, including a linked DD file - but ONLY when no evidence has been
  // collected, so compliance records are never destroyed. SUPER_ADMIN only
  // (enforced at the controller). Use archive for everything else.
  // DocuSign can be turned off at runtime via the 'docusign.enabled' setting
  // (default on), independent of whether the server env is configured.
  private async docuSignEnabled(): Promise<boolean> {
    const row = await this.prisma.siteSetting.findUnique({ where: { key: 'docusign.enabled' } });
    if (!row) return true;
    try {
      return JSON.parse(row.value) !== false;
    } catch {
      return true;
    }
  }

  async docuSignConfig() {
    const enabled = await this.docuSignEnabled();
    const configured = this.docusign.isConfigured();
    return { enabled, configured, available: enabled && configured };
  }

  // Send a (prefilled) PDF out for e-signature to the agent via DocuSign. The
  // file is streamed straight to DocuSign - nothing is stored; only the send is
  // audited (metadata, never the document bytes).
  async sendDocuSign(
    id: string,
    file: { buffer: Buffer; originalname?: string; mimetype?: string; size?: number } | undefined,
    dto: SendDocuSignDto,
    adminId?: string,
  ) {
    if (!file || !file.buffer?.length) throw new BadRequestException('A PDF file is required.');
    const isPdf = (file.mimetype || '').includes('pdf') || (file.originalname || '').toLowerCase().endsWith('.pdf');
    if (!isPdf) throw new BadRequestException('The uploaded file must be a PDF.');

    const app = await this.prisma.agentApplication.findUnique({ where: { id } });
    if (!app) throw new NotFoundException('Application not found');
    if (!(await this.docuSignEnabled())) {
      throw new ServiceUnavailableException('DocuSign sending is turned off.');
    }
    if (!this.docusign.isConfigured()) {
      throw new ServiceUnavailableException('DocuSign is not configured on the server.');
    }

    const signerName = (dto.signerName || '').trim() || `${app.firstName} ${app.lastName}`.trim();
    const signerEmail = (dto.signerEmail || '').trim() || app.email;
    if (!signerEmail) throw new BadRequestException('A signer email is required.');

    const cc = (dto.cc || '')
      .split(',')
      .map((e) => e.trim())
      .filter(Boolean)
      .map((email) => ({ name: email, email }));

    const num = (v?: string) =>
      v != null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : undefined;
    const fileName = file.originalname || 'document.pdf';

    const { envelopeId } = await this.docusign.sendDocumentForSignature({
      pdfBase64: file.buffer.toString('base64'),
      fileName,
      emailSubject: (dto.emailSubject || '').trim() || 'World Direct Link - documents for your signature',
      signer: { name: signerName, email: signerEmail },
      cc,
      anchorString: dto.anchorString?.trim() || undefined,
      anchorXOffset: num(dto.anchorXOffset),
      anchorYOffset: num(dto.anchorYOffset),
      page: num(dto.page),
      x: num(dto.x),
      y: num(dto.y),
    });

    await this.audit.log({
      action: 'agent.application.docusign.send',
      adminId,
      entity: 'AgentApplication',
      entityId: id,
      after: { envelopeId, signerEmail, fileName, ccCount: cc.length },
    });
    return { envelopeId };
  }

  async forceRemove(id: string, adminId?: string) {
    const existing = await this.prisma.agentApplication.findUnique({
      where: { id },
      include: {
        ddFile: { include: { documents: { select: { present: true, dropboxUrl: true } } } },
      },
    });
    if (!existing) throw new NotFoundException('Application not found');

    // SUPER_ADMIN-only force delete (enforced at the controller). Evidence no
    // longer blocks it - the linked DD file and its documents are removed too.
    // The deletion itself is always audited so there's a record of what went.
    const hadEvidence = !!existing.ddFile?.documents.some(
      (d) => d.present || (d.dropboxUrl && d.dropboxUrl.trim()),
    );
    if (existing.ddFile) {
      // Documents cascade with the DD file; the application FK is Restrict, so
      // the file must be removed before the application.
      await this.prisma.agentDDFile.delete({ where: { id: existing.ddFile.id } });
    }

    await this.prisma.agentApplication.delete({ where: { id } });
    await this.audit.log({
      action: 'agent.application.force_delete',
      adminId,
      entity: 'AgentApplication',
      entityId: id,
      before: {
        status: existing.status,
        applicant: `${existing.firstName} ${existing.lastName}`.trim(),
        company: existing.company,
        hadDdFile: !!existing.ddFile,
        hadEvidence,
      },
    });
    return { ok: true };
  }

  // Correct the business/service address on an application (e.g. a home address
  // was entered). Allowed even when locked; the DD file reads address from here.
  async updateAddress(
    id: string,
    dto: {
      businessStreet: string;
      businessCountry: string;
      businessState: string;
      businessCity: string;
      businessZip: string;
      businessPhone: string;
    },
    adminId?: string,
  ) {
    const existing = await this.prisma.agentApplication.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Application not found');

    const before = {
      businessStreet: existing.businessStreet,
      businessCity: existing.businessCity,
      businessState: existing.businessState,
      businessZip: existing.businessZip,
      businessCountry: existing.businessCountry,
      businessPhone: existing.businessPhone,
    };
    const updated = await this.prisma.agentApplication.update({
      where: { id },
      data: {
        businessStreet: dto.businessStreet,
        businessCountry: dto.businessCountry,
        businessState: dto.businessState,
        businessCity: dto.businessCity,
        businessZip: dto.businessZip,
        businessPhone: dto.businessPhone,
      },
    });
    await this.audit.log({
      action: 'agent.application.address.update',
      adminId,
      entity: 'AgentApplication',
      entityId: id,
      before,
      after: {
        businessStreet: dto.businessStreet,
        businessCity: dto.businessCity,
        businessState: dto.businessState,
        businessZip: dto.businessZip,
        businessCountry: dto.businessCountry,
        businessPhone: dto.businessPhone,
      },
    });
    return updated;
  }

  // Admin correction of applicant identity/business fields (typos, name
  // changes, wrong email). Signature/consent/submission metadata stay
  // immutable. If the linked DD file's agentName was derived from the old
  // name it is kept in sync, so the register doesn't drift.
  async updateApplicant(id: string, dto: UpdateApplicantDto, adminId?: string) {
    const existing = await this.prisma.agentApplication.findUnique({
      where: { id },
      include: { ddFile: { select: { id: true, agentName: true } } },
    });
    if (!existing) throw new NotFoundException('Application not found');

    const data: Record<string, string | boolean | null> = {};
    if (dto.firstName !== undefined) {
      if (!dto.firstName.trim()) throw new BadRequestException('First name cannot be empty');
      data.firstName = dto.firstName.trim();
    }
    if (dto.lastName !== undefined) {
      if (!dto.lastName.trim()) throw new BadRequestException('Last name cannot be empty');
      data.lastName = dto.lastName.trim();
    }
    if (dto.company !== undefined) data.company = dto.company.trim() || null;
    if (dto.email !== undefined) {
      if (!dto.email.trim()) throw new BadRequestException('Email cannot be empty');
      data.email = dto.email.trim();
    }
    if (dto.businessType !== undefined) {
      data.businessType = dto.businessType;
      // "Other" detail only makes sense alongside the Other type.
      data.businessTypeOther = dto.businessType === 'Other' ? (dto.businessTypeOther?.trim() || null) : null;
    }
    if (dto.applicantType !== undefined) data.applicantType = dto.applicantType;
    if (dto.businessPhone !== undefined) data.businessPhone = dto.businessPhone;
    if (dto.howFound !== undefined) {
      data.howFound = dto.howFound;
      data.howFoundOther = dto.howFound === 'Other' ? (dto.howFoundOther?.trim() || null) : null;
    }
    if (dto.productsOffered !== undefined) data.productsOffered = dto.productsOffered;
    if (dto.preferredLanguage !== undefined) {
      const other = dto.preferredLanguageOther?.trim() || null;
      // Same rule as the public form: "Other" must name the language.
      if (dto.preferredLanguage === 'Other' && !other) throw new BadRequestException('Name the preferred language');
      data.preferredLanguage = dto.preferredLanguage;
      data.preferredLanguageOther = dto.preferredLanguage === 'Other' ? other : null;
    }
    if (dto.monthlyVolume !== undefined) data.monthlyVolume = dto.monthlyVolume.trim() || null;

    // Yes/no answers and their follow-ups, kept consistent the way the public
    // form requires: "yes" needs the follow-up, "no" clears it. A follow-up sent
    // alone applies to the stored answer.
    const yesNo = (flag: 'currentlyProvides' | 'providedPast' | 'declinedBefore', text: 'currentProvider' | 'pastProvider' | 'declinedExplain', message: string, otherKey?: 'currentProviderOther' | 'pastProviderOther') => {
      if (dto[flag] === undefined && dto[text] === undefined) return;
      const answer = dto[flag] ?? existing[flag];
      const detail = (dto[text] ?? existing[text] ?? '').trim();
      if (answer && !detail) throw new BadRequestException(message);
      if (dto[flag] !== undefined) data[flag] = answer;
      data[text] = answer ? detail : null;
      if (otherKey && !answer) data[otherKey] = null;
    };
    yesNo('currentlyProvides', 'currentProvider', 'Enter the current money transfer provider', 'currentProviderOther');
    yesNo('providedPast', 'pastProvider', 'Enter the past money transfer provider', 'pastProviderOther');
    yesNo('declinedBefore', 'declinedExplain', 'Briefly explain the decline or cancellation');

    if (Object.keys(data).length === 0) return existing;

    const updated = await this.prisma.agentApplication.update({ where: { id }, data });

    // Keep a derived DD-file name in step with the corrected applicant.
    const derive = (company: string | null, first: string, last: string) => company?.trim() || `${first} ${last}`.trim();
    const oldDerived = derive(existing.company, existing.firstName, existing.lastName);
    const newDerived = derive(updated.company, updated.firstName, updated.lastName);
    let ddRenamed = false;
    if (existing.ddFile && existing.ddFile.agentName === oldDerived && newDerived !== oldDerived) {
      await this.prisma.agentDDFile.update({ where: { id: existing.ddFile.id }, data: { agentName: newDerived } });
      ddRenamed = true;
    }

    await this.audit.log({
      action: 'agent.application.applicant.update',
      adminId,
      entity: 'AgentApplication',
      entityId: id,
      // Prior value of exactly the fields this edit touched.
      before: Object.fromEntries(Object.keys(data).map((k) => [k, (existing as Record<string, unknown>)[k] ?? null])),
      after: { ...data, ...(ddRenamed ? { ddFileAgentName: newDerived } : {}) },
    });
    return updated;
  }

  // Admin correction of anticipated volume / locations (legacy applications
  // predate the fixed selections). Audited with before/after values - the
  // stored application record only changes through an explicit, logged edit.
  async updateDetails(
    id: string,
    dto: { anticipatedDollarVolume?: string; totalLocations?: string; comments?: string },
    adminId?: string,
  ) {
    const existing = await this.prisma.agentApplication.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Application not found');

    const data: Record<string, string | null> = {};
    if (dto.anticipatedDollarVolume !== undefined) data.anticipatedDollarVolume = dto.anticipatedDollarVolume;
    if (dto.totalLocations !== undefined) data.totalLocations = dto.totalLocations;
    // Comments are free text; an empty string clears the field.
    if (dto.comments !== undefined) data.comments = dto.comments.trim() || null;
    if (Object.keys(data).length === 0) return existing;

    const updated = await this.prisma.agentApplication.update({ where: { id }, data });
    await this.audit.log({
      action: 'agent.application.details.update',
      adminId,
      entity: 'AgentApplication',
      entityId: id,
      before: {
        anticipatedDollarVolume: existing.anticipatedDollarVolume,
        totalLocations: existing.totalLocations,
        comments: existing.comments,
      },
      after: data,
    });
    return updated;
  }

  async setStatus(id: string, status: string, adminId?: string) {
    if (!APPLICATION_STATUSES.includes(status as (typeof APPLICATION_STATUSES)[number])) {
      throw new BadRequestException('Invalid application status');
    }

    const existing = await this.prisma.agentApplication.findUnique({
      where: { id },
      include: { ddFile: { select: { stage: true } } },
    });
    if (!existing) throw new NotFoundException('Application not found');

    // Keep the two state machines coherent: while the linked DD file is live
    // or onboarding, walking the application back to NEW/REVIEWING/REJECTED
    // would show an active branch under a rejected application. The DD file
    // must be resolved first (moved back to review, or terminated - a
    // TERMINATED file no longer blocks, since nothing is live under it).
    const ddAdvanced = existing.ddFile && ['DD_IN_PROGRESS', 'ACTIVE', 'SUSPENDED'].includes(existing.ddFile.stage);
    if (ddAdvanced && status !== 'APPROVED') {
      throw new BadRequestException(
        `This application's due-diligence file is already ${existing.ddFile!.stage.replace(/_/g, ' ').toLowerCase()}. ` +
          'Update the DD file stage first - the application follows the DD lifecycle once onboarding has started.',
      );
    }

    const updated = await this.prisma.agentApplication.update({ where: { id }, data: { status } });

    // Audit every transition (previously unlogged - compliance gap).
    await this.audit.log({
      action: 'agent.application.status.change',
      adminId,
      entity: 'AgentApplication',
      entityId: id,
      before: { status: existing.status },
      after: { status },
    });

    // On approval, open the agent's DD file so onboarding can begin (idempotent).
    if (status === 'APPROVED' && adminId) {
      await this.dd.ensureFileForApplication(id, adminId);
    }
    return updated;
  }

  /** One-page branded PDF of a single application (works with or without a DD file). */
  async exportPdf(id: string, adminId?: string): Promise<{ pdf: Buffer; filename: string }> {
    const app = await this.prisma.agentApplication.findUnique({ where: { id } });
    if (!app) throw new NotFoundException('Application not found');
    const { logo, address } = await this.dd.brandAssets();
    const pdf = await buildAgentApplicationPdf(app, { logo, address });
    const safe = `${app.firstName} ${app.lastName}`.replace(/[^a-z0-9]+/gi, '-').toLowerCase().replace(/^-|-$/g, '') || 'applicant';
    if (adminId) {
      await this.audit.log({ action: 'agent.application.export', adminId, entity: 'AgentApplication', entityId: id });
    }
    return { pdf, filename: `application-${safe}.pdf` };
  }

  /** Excel export of the (role-scoped) application queue for reporting. */
  async exportExcel(adminId: string, role: string | undefined, archived = false): Promise<Buffer> {
    const apps = await this.listAll(undefined, adminId, role, archived);

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet(archived ? 'Archived applications' : 'Applications');
    ws.columns = [
      { header: 'Submitted', key: 'createdAt', width: 12 },
      { header: 'Status', key: 'status', width: 11 },
      { header: 'DD stage', key: 'ddStage', width: 15 },
      { header: 'Type', key: 'applicantType', width: 11 },
      { header: 'First name', key: 'firstName', width: 14 },
      { header: 'Last name', key: 'lastName', width: 14 },
      { header: 'Company', key: 'company', width: 24 },
      { header: 'Email', key: 'email', width: 26 },
      { header: 'Phone', key: 'businessPhone', width: 14 },
      { header: 'Street', key: 'businessStreet', width: 26 },
      { header: 'City', key: 'businessCity', width: 16 },
      { header: 'State', key: 'businessState', width: 14 },
      { header: 'ZIP', key: 'businessZip', width: 10 },
      { header: 'Business type', key: 'businessType', width: 16 },
      { header: 'Products', key: 'productsOffered', width: 18 },
      { header: 'Anticipated volume', key: 'anticipatedDollarVolume', width: 20 },
      { header: 'Locations', key: 'totalLocations', width: 10 },
      { header: 'Current provider', key: 'currentProvider', width: 18 },
      { header: 'Past provider', key: 'pastProvider', width: 18 },
      { header: 'Declined before', key: 'declinedBefore', width: 13 },
      { header: 'Preferred language', key: 'preferredLanguage', width: 16 },
      { header: 'How found', key: 'howFound', width: 22 },
      { header: 'Signed by', key: 'signatureName', width: 18 },
      { header: 'Signed at', key: 'signatureAcceptedAt', width: 12 },
    ];
    ws.getRow(1).font = { bold: true };
    ws.views = [{ state: 'frozen', ySplit: 1 }];

    for (const a of apps) {
      ws.addRow({
        ...a,
        createdAt: a.createdAt.toISOString().slice(0, 10),
        signatureAcceptedAt: a.signatureAcceptedAt ? a.signatureAcceptedAt.toISOString().slice(0, 10) : '',
        declinedBefore: a.declinedBefore ? 'Yes' : 'No',
        ddStage: a.ddFile?.stage ?? '',
      });
    }

    await this.audit.log({
      action: 'agent.application.export_excel',
      adminId,
      entity: 'AgentApplication',
      after: { rows: apps.length, archived },
    });
    return Buffer.from(await wb.xlsx.writeBuffer());
  }

  async remove(id: string, adminId?: string) {
    const existing = await this.prisma.agentApplication.findUnique({
      where: { id },
      include: { ddFile: { select: { id: true } } },
    });
    if (!existing) throw new NotFoundException('Application not found');
    if (existing.ddFile || existing.status === 'APPROVED') {
      throw new BadRequestException('Cannot delete an approved application or one linked to a DD file');
    }

    await this.prisma.agentApplication.delete({ where: { id } });
    await this.audit.log({
      action: 'agent.application.delete',
      adminId,
      entity: 'AgentApplication',
      entityId: id,
      before: {
        status: existing.status,
        applicant: `${existing.firstName} ${existing.lastName}`.trim(),
        company: existing.company,
      },
    });
    return { ok: true };
  }
}
