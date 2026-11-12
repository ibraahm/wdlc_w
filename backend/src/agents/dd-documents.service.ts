import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { DD_DOC_STATUS, docPolicy } from './dd-catalog';
import { assertPlausibleDate, computeDocStatus, currentDocStatus } from './dd-status.util';
import { safeHttpUrl } from '../common/sanitize';
import { UpdateDocumentDto, SetRiskDto } from './dto/dd.dto';

/**
 * The document register of a DD file: each catalog item's presence, date and
 * evidence link, and the status derived from them. The file's risk rating
 * lives here too because it sets the recheck cadence those statuses follow.
 */
@Injectable()
export class DdDocumentsService {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  async updateDocument(fileId: string, code: string, dto: UpdateDocumentDto, adminId: string) {
    const doc = await this.prisma.agentDocument.findUnique({
      where: { ddFileId_code: { ddFileId: fileId, code } },
    });
    if (!doc) throw new NotFoundException('Document not found');

    const ddFile = await this.prisma.agentDDFile.findUnique({ where: { id: fileId }, select: { riskRating: true } });
    const { dateBasis, recheckMonths } = docPolicy(code, ddFile?.riskRating);
    const applicable = doc.status !== DD_DOC_STATUS.NA;

    const present = dto.present ?? doc.present;
    // A NONE-basis document never carries a date. For the rest the stored date
    // is either an expiry or a received date.
    let expiry =
      dto.expiry === null ? null : dto.expiry !== undefined ? new Date(dto.expiry) : doc.expiry;
    if (dateBasis === 'NONE') {
      expiry = null;
    } else if (dto.expiry) {
      if (!expiry || isNaN(expiry.getTime())) throw new BadRequestException('Enter a valid date');
      assertPlausibleDate(expiry, 'date');
    }
    const status = computeDocStatus({ present, applicable, dateBasis, recheckMonths, date: expiry });

    // Evidence links are stored and later rendered as clickable hrefs in the
    // admin UI, so only accept a real http(s) URL (empty clears the link).
    let dropboxUrl = doc.dropboxUrl;
    if (dto.dropboxUrl !== undefined) {
      const trimmed = (dto.dropboxUrl ?? '').trim();
      if (!trimmed) {
        dropboxUrl = null;
      } else {
        const valid = safeHttpUrl(trimmed);
        if (!valid) throw new BadRequestException('The evidence link must be a full http(s) URL (e.g. https://www.dropbox.com/…)');
        dropboxUrl = valid;
      }
    }

    const before = { present: doc.present, expiry: doc.expiry, status: doc.status, dropboxUrl: doc.dropboxUrl };
    const updated = await this.prisma.agentDocument.update({
      where: { ddFileId_code: { ddFileId: fileId, code } },
      data: {
        present,
        expiry,
        status,
        notes: dto.notes ?? doc.notes,
        dropboxUrl,
      },
    });
    // Touch the parent so list ordering reflects activity.
    await this.prisma.agentDDFile.update({ where: { id: fileId }, data: { updatedAt: new Date() } });

    this.audit.log({
      action: 'agent.dd.document.update',
      adminId,
      entity: 'AgentDocument',
      entityId: updated.id,
      before,
      after: { present, expiry, status, dropboxUrl: updated.dropboxUrl },
    });
    return updated;
  }

  /**
   * Recomputes statuses across ALL files (nightly job entry point). Only writes
   * rows whose status actually changed; returns how many transitioned.
   */
  async recomputeAllStatuses(): Promise<{ scanned: number; changed: number }> {
    const [docs, files] = await Promise.all([
      this.prisma.agentDocument.findMany({
        where: { status: { not: DD_DOC_STATUS.NA } },
        select: { id: true, ddFileId: true, code: true, present: true, expiry: true, status: true },
      }),
      this.prisma.agentDDFile.findMany({ select: { id: true, riskRating: true } }),
    ]);
    const riskByFile = new Map(files.map((f) => [f.id, f.riskRating]));

    const transitions = new Map<string, { from: string; to: string; ids: string[] }>();
    for (const doc of docs) {
      const status = currentDocStatus(doc, riskByFile.get(doc.ddFileId));
      if (status === doc.status) continue;
      const key = `${doc.status}>${status}`;
      const group = transitions.get(key) ?? { from: doc.status, to: status, ids: [] };
      group.ids.push(doc.id);
      transitions.set(key, group);
    }

    // Guarding on the old status skips rows an admin changed mid-run. Chunked
    // so a large backlog stays under Postgres's bind-parameter limit.
    const CHUNK = 1000;
    const updates = [...transitions.values()].flatMap(({ from, to, ids }) =>
      Array.from({ length: Math.ceil(ids.length / CHUNK) }, (_, i) =>
        this.prisma.agentDocument.updateMany({
          where: { id: { in: ids.slice(i * CHUNK, (i + 1) * CHUNK) }, status: from },
          data: { status: to },
        }),
      ),
    );
    const results = await this.prisma.$transaction(updates);
    const changed = results.reduce((n, r) => n + r.count, 0);
    return { scanned: docs.length, changed };
  }

  /** Recomputes one file's document statuses after its risk rating changed. */
  private async recomputeStatuses(fileId: string): Promise<void> {
    const [file, docs] = await Promise.all([
      this.prisma.agentDDFile.findUnique({ where: { id: fileId }, select: { riskRating: true } }),
      this.prisma.agentDocument.findMany({ where: { ddFileId: fileId } }),
    ]);
    for (const doc of docs) {
      if (doc.status === DD_DOC_STATUS.NA) continue;
      const status = currentDocStatus(doc, file?.riskRating);
      if (status !== doc.status) {
        await this.prisma.agentDocument.update({ where: { id: doc.id }, data: { status } });
      }
    }
  }

  /** An admin setting the rating by hand; recorded even when it re-states the current rating. */
  setRisk(id: string, dto: SetRiskDto, adminId: string) {
    return this.applyRiskRating(id, dto.riskRating, adminId, { auditWhenUnchanged: true });
  }

  /**
   * The one way a file's risk rating is written. A changed rating is audited
   * and, because risk-based recheck cadences (e.g. the onsite review) follow
   * it, the file's document statuses are re-derived straight away.
   */
  async applyRiskRating(id: string, riskRating: string, adminId: string, { auditWhenUnchanged = false } = {}) {
    const file = await this.prisma.agentDDFile.findUnique({ where: { id } });
    if (!file) throw new NotFoundException('DD file not found');
    const changed = file.riskRating !== riskRating;
    const updated = await this.prisma.agentDDFile.update({ where: { id }, data: { riskRating } });
    if (changed || auditWhenUnchanged) {
      this.audit.log({
        action: 'agent.dd.risk.change',
        adminId,
        entity: 'AgentDDFile',
        entityId: id,
        before: { riskRating: file.riskRating },
        after: { riskRating },
      });
    }
    if (changed) await this.recomputeStatuses(id);
    return updated;
  }
}
