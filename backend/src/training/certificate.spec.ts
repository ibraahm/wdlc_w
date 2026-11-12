import { buildCertificatePdf, DEFAULT_CERT_LAYOUT } from './certificate';
import { PNG_1x1, hasImage, pdfText } from '../common/testing/pdf-fixtures';

const sample = {
  learnerName: 'Jordan A. Sample',
  courseTitle: 'AML Essentials',
  category: 'Compliance',
  score: 95,
  completedAt: new Date('2026-06-17T12:00:00Z'),
  branchCode: 'USWDLC',
  certificateId: 'SAMPLE1234',
};

describe('buildCertificatePdf', () => {
  it('the built-in design names the learner, the course, the result and the certificate', async () => {
    const pdf = await buildCertificatePdf(sample);
    const lines = pdfText(pdf);

    expect(hasImage(pdf)).toBe(false);
    expect(lines).toContain('CERTIFICATE OF COMPLETION');
    expect(lines).toContain('Jordan A. Sample');
    expect(lines).toContain('AML Essentials');
    expect(lines.some((l) => l.includes('Score 95%') && l.includes('June 17, 2026'))).toBe(true);
    expect(lines.some((l) => l.includes('Certificate ID: SAMPLE1234') && l.includes('Branch: USWDLC'))).toBe(true);
  });

  it('an uploaded template replaces the built-in design and carries only the fields its layout shows', async () => {
    const layout = { ...DEFAULT_CERT_LAYOUT, details: { ...DEFAULT_CERT_LAYOUT.details, show: false } };

    const pdf = await buildCertificatePdf(sample, { image: PNG_1x1, layout });

    expect(hasImage(pdf)).toBe(true);
    expect(pdfText(pdf)).toEqual(['Jordan A. Sample', 'AML Essentials', expect.stringContaining('Certificate ID: SAMPLE1234')]);
  });
});
