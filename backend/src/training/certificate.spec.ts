import { buildCertificatePdf, DEFAULT_CERT_LAYOUT } from './certificate';
import { PNG_1x1, isPdf } from '../common/testing/pdf-fixtures';

const sample = {
  learnerName: 'Jordan A. Sample',
  courseTitle: 'AML Essentials',
  category: 'Compliance',
  score: 95,
  completedAt: new Date('2026-06-17T00:00:00Z'),
  branchCode: 'USWDLC',
  certificateId: 'SAMPLE1234',
};

// A valid 1x1 transparent PNG.
describe('buildCertificatePdf', () => {
  it('renders the built-in design when no template is supplied', async () => {
    const pdf = await buildCertificatePdf(sample);
    expect(isPdf(pdf)).toBe(true);
  });

  it('renders with an uploaded template + field layout', async () => {
    const pdf = await buildCertificatePdf(sample, { image: PNG_1x1, layout: DEFAULT_CERT_LAYOUT });
    expect(isPdf(pdf)).toBe(true);
  });
});
