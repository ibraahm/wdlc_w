import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { MailService } from '../common/mail.service';
import { RequestMeta } from '../common/request-meta.decorator';

@Injectable()
export class FormService {
  constructor(private prisma: PrismaService, private audit: AuditService, private mail: MailService) {}

  // ── Public ────────────────────────────────────────────────────────────────
  // Returns a published form by slug with its parsed field definitions.
  async getPublic(slug: string) {
    const form = await this.prisma.form.findUnique({ where: { slug } });
    if (!form || form.status !== 'PUBLISHED') {
      throw new NotFoundException(`Form "${slug}" not found`);
    }
    return this.serialize(form);
  }

  async submit(
    slug: string,
    data: Record<string, unknown>,
    meta: RequestMeta,
  ) {
    const form = await this.prisma.form.findUnique({ where: { slug } });
    if (!form || form.status !== 'PUBLISHED') {
      throw new NotFoundException(`Form "${slug}" not found`);
    }
    // Validate required fields server-side.
    const fields = this.parseFields(form.fields);
    for (const f of fields) {
      if (f.required && f.type !== 'heading') {
        const v = data?.[f.name];
        if (v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0)) {
          throw new BadRequestException(`Missing required field: ${f.label || f.name}`);
        }
      }
    }
    // Collapse accidental double-submits: an identical payload to the same form
    // within a short window returns the existing record instead of a duplicate.
    const serialized = JSON.stringify(data ?? {});
    const recent = await this.prisma.formSubmission.findFirst({
      where: { formId: form.id, data: serialized, createdAt: { gte: new Date(Date.now() - 10 * 60_000) } },
      orderBy: { createdAt: 'desc' },
      select: { id: true },
    });
    if (recent) return { ok: true, id: recent.id, duplicate: true };

    const submission = await this.prisma.formSubmission.create({
      data: {
        formId: form.id,
        data: serialized,
        ip: meta.ip ?? null,
        userAgent: meta.userAgent ?? null,
      },
    });
    return { ok: true, id: submission.id };
  }

  // All submissions across every form in one query (for the unified inbox),
  // newest first and capped. Avoids the per-form request fan-out.
  async listAllSubmissions(archived: boolean) {
    const subs = await this.prisma.formSubmission.findMany({
      where: { archivedAt: archived ? { not: null } : null },
      orderBy: { createdAt: 'desc' },
      take: 1000,
      include: {
        form: { select: { id: true, name: true } },
        messages: { orderBy: { createdAt: 'asc' } },
      },
    });
    return subs.map((s) => ({
      form: s.form,
      submission: {
        id: s.id,
        status: s.status,
        assignee: s.assignee,
        data: this.safeParse(s.data),
        archivedAt: s.archivedAt,
        createdAt: s.createdAt,
        updatedAt: s.updatedAt,
        messages: s.messages,
      },
    }));
  }

  // ── Admin: submissions ─────────────────────────────────────────────────────
  async archiveSubmission(submissionId: string, adminId: string, archived: boolean) {
    await this.prisma.formSubmission.update({
      where: { id: submissionId },
      data: { archivedAt: archived ? new Date() : null, archivedBy: archived ? adminId : null },
    });
    await this.audit.log({
      action: archived ? 'form.submission.archive' : 'form.submission.unarchive',
      adminId,
      entity: 'FormSubmission',
      entityId: submissionId,
    });
    return { ok: true };
  }

  // ── Case management: status, internal notes, emailed replies ──────────────
  private submitterEmail(data: unknown): string | null {
    const d = (data ?? {}) as Record<string, unknown>;
    const v = d.email ?? d.emailAddress ?? d.Email;
    return typeof v === 'string' && v.includes('@') ? v : null;
  }

  async setSubmissionStatus(submissionId: string, status: string, adminId: string, assignee?: string) {
    // Routine inbox triage — not audited (low-value, high-frequency).
    const updated = await this.prisma.formSubmission.update({
      where: { id: submissionId },
      data: { status, ...(assignee !== undefined ? { assignee } : {}) },
    });
    return updated;
  }

  async addNote(submissionId: string, body: string, admin: { id: string; name?: string }) {
    // The note content is the record (stored on SubmissionMessage); no separate audit entry.
    const msg = await this.prisma.submissionMessage.create({
      data: { submissionId, kind: 'NOTE', body, authorId: admin.id, authorName: admin.name },
    });
    await this.prisma.formSubmission.update({ where: { id: submissionId }, data: { updatedAt: new Date() } });
    return msg;
  }

  async reply(submissionId: string, subject: string, body: string, admin: { id: string; name?: string }) {
    const sub = await this.prisma.formSubmission.findUnique({ where: { id: submissionId } });
    if (!sub) throw new NotFoundException('Submission not found');
    const to = this.submitterEmail(this.safeParse(sub.data));
    if (!to) throw new BadRequestException('This submission has no email address to reply to.');

    let emailError: string | null = null;
    try {
      await this.mail.sendSubmissionReply(to, subject, body);
    } catch (err) {
      emailError = (err as Error).message;
    }
    const msg = await this.prisma.submissionMessage.create({
      data: { submissionId, kind: 'REPLY', body, toEmail: to, authorId: admin.id, authorName: admin.name, emailError },
    });
    await this.prisma.formSubmission.update({
      where: { id: submissionId },
      data: { status: 'RESPONDED', updatedAt: new Date() },
    });
    await this.audit.log({ action: 'form.submission.reply', adminId: admin.id, entity: 'FormSubmission', entityId: submissionId, after: { to, emailError } });
    if (emailError) throw new BadRequestException(`Reply saved but email failed to send: ${emailError}`);
    return msg;
  }

  async deleteSubmission(submissionId: string, adminId: string) {
    await this.prisma.formSubmission.delete({ where: { id: submissionId } });
    await this.audit.log({ action: 'form.submission.delete', adminId, entity: 'FormSubmission', entityId: submissionId });
    return { ok: true };
  }

  // ── helpers ─────────────────────────────────────────────────────────────
  private serialize(form: { fields: string } & Record<string, unknown>) {
    return { ...form, fields: this.safeParse(form.fields) };
  }

  private parseFields(raw: string): Array<{ name: string; label?: string; type?: string; required?: boolean }> {
    const parsed = this.safeParse(raw);
    return Array.isArray(parsed) ? parsed : [];
  }

  private safeParse(raw: string): unknown {
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  }
}
