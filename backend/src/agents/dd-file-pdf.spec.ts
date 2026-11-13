import { buildDdFilePdf, type DdFilePdfData } from './dd-file-pdf';
import { PNG_1x1, hasImage, pdfText } from '../common/testing/pdf-fixtures';

const data: DdFilePdfData = {
  generatedAt: new Date('2026-06-17T12:00:00Z'),
  generatedBy: 'compliance@wdlc.test',
  agentName: 'Acme Money Services',
  entityType: 'BUSINESS',
  branchCode: 'USWDLC',
  states: 'GA, FL',
  stage: 'ACTIVE',
  riskRating: 'MEDIUM',
  onboardedAt: new Date('2026-01-10T00:00:00Z'),
  lastReviewedAt: new Date('2026-03-01T00:00:00Z'),
  reviewedBy: 'Officer A',
  nextReviewDueAt: new Date('2027-03-01T00:00:00Z'),
  business: { company: 'Acme LLC', address: '1 Main St · Atlanta, GA 30301 · US', email: 'ops@acme.test', phone: '+1 555 0100' },
  documents: [
    { section: 'DOCUMENTATION', label: 'Signed application', status: 'OK', present: true, expiry: null },
    { section: 'COMPLIANCE', label: 'BSA training (initial)', status: 'MISSING', present: false, expiry: null },
    { section: 'ONGOING', label: 'OFAC re-screen (annual)', status: 'EXPIRED', present: true, expiry: new Date('2025-06-16T00:00:00Z') },
  ],
};

/** The lines that follow `line`, up to `count` of them. */
const after = (lines: string[], line: string, count: number) => lines.slice(lines.indexOf(line) + 1, lines.indexOf(line) + 1 + count);

describe('buildDdFilePdf', () => {
  it('shows who the agent is and where the file stands', async () => {
    const lines = pdfText(await buildDdFilePdf(data));

    expect(after(lines, 'BUSINESS NAME', 1)).toEqual(['Acme Money Services']);
    expect(after(lines, 'BRANCH CODE', 1)).toEqual(['USWDLC']);
    expect(after(lines, 'STAGE', 1)).toEqual(['ACTIVE']);
    expect(after(lines, 'RISK RATING', 1)).toEqual(['MEDIUM']);
    expect(after(lines, 'LAST REVIEWED', 1)).toEqual(['Mar 1, 2026 by Officer A']);
    expect(after(lines, 'NEXT REVIEW DUE', 1)).toEqual(['Mar 1, 2027']);
  });

  it('lists each document under its section with its status and due date', async () => {
    const lines = pdfText(await buildDdFilePdf(data));

    expect(after(lines, 'Compliance documentation', 6).slice(3)).toEqual(['BSA training (initial)', 'MISSING', '\x97']);
    expect(after(lines, 'Ongoing due diligence', 6).slice(3)).toEqual(['OFAC re-screen (annual)', 'EXPIRED', 'Jun 16, 2025']);
  });

  it('leaves out a section that has no documents', async () => {
    const lines = pdfText(await buildDdFilePdf({ ...data, documents: data.documents.slice(0, 1) }));

    expect(lines).toContain('Business and principal documentation');
    expect(lines).not.toContain('Compliance documentation');
    expect(lines).not.toContain('Ongoing due diligence');
  });

  it('embeds the brand logo, and still produces the file when the logo is unreadable', async () => {
    expect(hasImage(await buildDdFilePdf(data))).toBe(false);
    expect(hasImage(await buildDdFilePdf(data, { logo: PNG_1x1 }))).toBe(true);

    const withBadLogo = await buildDdFilePdf(data, { logo: Buffer.from('not an image') });
    expect(hasImage(withBadLogo)).toBe(false);
    expect(pdfText(withBadLogo)).toContain('Agent Due Diligence File');
  });
});
