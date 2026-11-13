import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AddSignatureDocDto, UpdateSignatureDocDto, SIGNATURE_DOC_STATUS } from './dto/dd.dto';

/**
 * Manual document-signature tracking on a DD file (sent / signed, by hand). It
 * is operational record-keeping, so it is deliberately not audited.
 */
@Injectable()
export class DdSignaturesService {
  constructor(private prisma: PrismaService) {}

  async addSignatureDoc(ddFileId: string, dto: AddSignatureDocDto) {
    const file = await this.prisma.agentDDFile.findUnique({ where: { id: ddFileId }, select: { id: true } });
    if (!file) throw new NotFoundException('DD file not found');
    const label = (dto.label || '').trim();
    if (!label) throw new BadRequestException('A document name is required.');
    const row = await this.prisma.dDSignatureDoc.create({
      data: { ddFileId, label, method: dto.method?.trim() || null },
    });
    return row;
  }

  async updateSignatureDoc(id: string, dto: UpdateSignatureDocDto) {
    const existing = await this.prisma.dDSignatureDoc.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Tracking row not found');

    const status = dto.status ?? existing.status;
    // Stamp sent/signed dates from the status transition unless explicitly given.
    let sentAt = dto.sentAt !== undefined ? (dto.sentAt ? new Date(dto.sentAt) : null) : existing.sentAt;
    let signedAt = dto.signedAt !== undefined ? (dto.signedAt ? new Date(dto.signedAt) : null) : existing.signedAt;
    if (dto.status) {
      if ((status === SIGNATURE_DOC_STATUS.SENT || status === SIGNATURE_DOC_STATUS.SIGNED) && !sentAt) sentAt = new Date();
      if (status === SIGNATURE_DOC_STATUS.SIGNED && !signedAt) signedAt = new Date();
    }

    const updated = await this.prisma.dDSignatureDoc.update({
      where: { id },
      data: {
        label: dto.label?.trim() || existing.label,
        status,
        method: dto.method !== undefined ? (dto.method?.trim() || null) : existing.method,
        sentAt,
        signedAt,
        notes: dto.notes !== undefined ? (dto.notes?.trim() || null) : existing.notes,
      },
    });
    return updated;
  }

  async deleteSignatureDoc(id: string) {
    const existing = await this.prisma.dDSignatureDoc.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Tracking row not found');
    await this.prisma.dDSignatureDoc.delete({ where: { id } });
    return { ok: true };
  }
}
