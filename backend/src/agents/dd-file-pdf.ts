import { GOLD, NAVY, drawImage, renderPdf, shortDateTime, shortDateUtc } from '../common/pdf-kit';
import { companyLegalLine } from '../common/company';

export interface DdFileDocRow {
  section: 'DOCUMENTATION' | 'COMPLIANCE' | 'ONGOING';
  label: string;
  status: 'OK' | 'EXPIRING' | 'EXPIRED' | 'MISSING' | 'NA';
  present: boolean;
  expiry: Date | null;
  // The actionable date: an expiry, or recheck-due (received + cadence).
  dueDate?: Date | null;
  dateBasis?: 'EXPIRY' | 'RECEIVED' | 'NONE';
}

export interface DdFilePdfData {
  generatedAt: Date;
  generatedBy: string;          // admin name/email
  agentName: string;
  entityType: string;           // 'BUSINESS' | 'INDIVIDUAL'
  branchCode?: string | null;
  states?: string | null;
  stage: string;
  riskRating?: string | null;
  onboardedAt?: Date | null;
  lastReviewedAt?: Date | null;
  reviewedBy?: string | null;
  nextReviewDueAt?: Date | null;
  business: { company?: string | null; address?: string | null; email?: string | null; phone?: string | null };
  documents: DdFileDocRow[];
}

const GRAY = '#6b7280';

const STATUS_COLOR: Record<DdFileDocRow['status'], string> = {
  OK: '#166534',
  EXPIRING: '#b45309',
  EXPIRED: '#b91c1c',
  MISSING: '#6b7280',
  NA: '#9ca3af',
};

const SECTIONS: { key: DdFileDocRow['section']; title: string }[] = [
  { key: 'DOCUMENTATION', title: 'Business and principal documentation' },
  { key: 'COMPLIANCE', title: 'Compliance documentation' },
  { key: 'ONGOING', title: 'Ongoing due diligence' },
];

// A clean, regulator-presentable Agent Due Diligence File.
export async function buildDdFilePdf(
  data: DdFilePdfData,
  brand?: { logo?: Buffer; address?: string | null },
): Promise<Buffer> {
  return renderPdf({ size: 'LETTER', layout: 'portrait', margin: 48 }, (doc) => {

    const M = 48;                          // page margin
    const W = doc.page.width;
    const usable = W - M * 2;              // ~516pt
    const bottom = () => doc.page.height - 60; // pagination threshold

    const logoDrawn = !!brand?.logo && drawImage(doc, brand.logo, M, M, { fit: [150, 48] });
    const titleX = logoDrawn ? M + 162 : M; // logo width + gap
    const titleW = W - M - titleX;
    doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(20)
      .text('Agent Due Diligence File', titleX, M, { width: titleW });
    doc.fillColor(GOLD).font('Helvetica').fontSize(10)
      .text(companyLegalLine(' — '), titleX, doc.y + 2, { width: titleW });
    if (brand?.address) {
      doc.fillColor(GRAY).font('Helvetica').fontSize(8.5).text(brand.address, titleX, doc.y + 1, { width: titleW });
    }

    let y = Math.max(doc.y, M + 48) + 12;
    doc.moveTo(M, y).lineTo(W - M, y).lineWidth(0.75).stroke('#d1d5db');
    y += 12;

    doc.fillColor(GRAY).font('Helvetica').fontSize(9)
      .text(`Generated: ${shortDateTime(data.generatedAt)}  ·  By: ${data.generatedBy}`, M, y, { width: usable });
    y = doc.y + 14;

    const kv = (label: string, value: string, x: number, w: number, atY: number): number => {
      doc.fillColor(GRAY).font('Helvetica-Bold').fontSize(8)
        .text(label.toUpperCase(), x, atY, { width: w });
      doc.fillColor('#111827').font('Helvetica').fontSize(10)
        .text(value || '—', x, doc.y + 1, { width: w });
      return doc.y + 8;
    };

    const colW = (usable - 24) / 2;
    const colX = [M, M + colW + 24];

    // Draws rows of key/value pairs across two columns; returns the new y.
    const kvBlock = (rows: [string, string][], startY: number): number => {
      let leftY = startY;
      let rightY = startY;
      rows.forEach((row, i) => {
        const col = i % 2;
        const atY = col === 0 ? leftY : rightY;
        const next = kv(row[0], row[1], colX[col], colW, atY);
        if (col === 0) leftY = next; else rightY = next;
      });
      return Math.max(leftY, rightY);
    };

    doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(11).text('Agent', M, y, { width: usable });
    y = doc.y + 6;
    y = kvBlock([
      [data.entityType === 'BUSINESS' ? 'Business name' : 'Agent name', data.agentName],
      ['Entity type', data.entityType],
      ['Branch code', data.branchCode || '—'],
      ['State(s)', data.states || '—'],
      ['Company', data.business.company || '—'],
      ['Address', data.business.address || '—'],
      ['Email', data.business.email || '—'],
      ['Phone', data.business.phone || '—'],
    ], y);
    y += 10;

    doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(11).text('Status', M, y, { width: usable });
    y = doc.y + 6;
    const lastReviewed = data.lastReviewedAt
      ? `${shortDateUtc(data.lastReviewedAt)}${data.reviewedBy ? ` by ${data.reviewedBy}` : ''}`
      : '—';
    y = kvBlock([
      ['Stage', data.stage],
      ['Risk rating', data.riskRating || 'Not assessed'],
      ['Onboarded', shortDateUtc(data.onboardedAt)],
      ['Last reviewed', lastReviewed],
      ['Next review due', shortDateUtc(data.nextReviewDueAt)],
    ], y);
    y += 14;

    const cDoc = M;
    const cStatus = M + usable - 150;
    const cExpiry = M + usable - 70;
    const wDoc = cStatus - cDoc - 8;

    const ensure = (need: number) => {
      if (y + need > bottom()) {
        doc.addPage();
        y = M;
      }
    };

    for (const sec of SECTIONS) {
      const rows = data.documents.filter((d) => d.section === sec.key);
      if (rows.length === 0) continue;

      // Don't orphan a section header at the very bottom.
      ensure(40);
      doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(11).text(sec.title, M, y, { width: usable });
      y = doc.y + 6;

      doc.fillColor(GRAY).font('Helvetica-Bold').fontSize(8);
      doc.text('DOCUMENT', cDoc, y, { width: wDoc, lineBreak: false });
      doc.text('STATUS', cStatus, y, { width: 70, lineBreak: false });
      doc.text('DUE / EXPIRY', cExpiry, y, { width: 90, lineBreak: false });
      y = doc.y + 4;
      doc.moveTo(M, y).lineTo(W - M, y).lineWidth(0.5).stroke('#e5e7eb');
      y += 5;

      for (const row of rows) {
        ensure(16);
        doc.fillColor('#111827').font('Helvetica').fontSize(8.5)
          .text(row.label, cDoc, y, { width: wDoc, lineBreak: false, ellipsis: true });
        doc.fillColor(STATUS_COLOR[row.status]).font('Helvetica-Bold').fontSize(8.5)
          .text(row.status, cStatus, y, { width: 70, lineBreak: false });
        doc.fillColor('#374151').font('Helvetica').fontSize(8.5)
          .text(shortDateUtc(row.dueDate ?? row.expiry), cExpiry, y, { width: 90, lineBreak: false });
        y += 14;
      }
      y += 8;
    }

    ensure(40);
    doc.fillColor(GRAY).font('Helvetica').fontSize(8)
      .text(
        'This file record was generated from World Direct Link compliance records as of the generation date. Documents are retained in the secure DD file.',
        M, y, { width: usable },
      );

  });
}
