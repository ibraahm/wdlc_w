import { buildAgentApplicationPdf } from './application-pdf';
import { pdfText } from '../common/testing/pdf-fixtures';

const app = {
  id: 'app_1234567890',
  applicantType: 'BUSINESS',
  firstName: 'Jordan',
  lastName: 'Sample',
  company: 'Acme Money Services LLC',
  businessStreet: '1 Main St',
  businessCountry: 'US',
  businessState: 'GA',
  businessCity: 'Atlanta',
  businessZip: '30301',
  businessPhone: '+1 555 0100',
  email: 'ops@acme.test',
  howFound: 'Other',
  howFoundOther: 'Referral',
  businessType: 'Other',
  businessTypeOther: 'Convenience store',
  productsOffered: 'Money transfer',
  currentlyProvides: true,
  currentProvider: 'Provider X',
  providedPast: false,
  pastProvider: null,
  declinedBefore: false,
  declinedExplain: null,
  preferredLanguage: 'English',
  preferredLanguageOther: null,
  monthlyVolume: '$50k-$100k',
  totalLocations: '2',
  comments: 'Looking forward to partnering.',
  signatureName: 'Jordan Sample',
  signatureTitle: 'Owner',
  signatureConsent: true,
  signatureConsentText: 'I agree to sign electronically.',
  signatureAcceptedAt: new Date('2026-06-17T00:00:00Z'),
  createdAt: new Date('2026-06-16T00:00:00Z'),
  signatureIp: '203.0.113.5',
  signatureUserAgent: 'ProbeBrowser/9.9',
} as never;

describe('buildAgentApplicationPdf', () => {
  it('reproduces the applicant\'s answers, with "Other" choices spelled out', async () => {
    const lines = pdfText(await buildAgentApplicationPdf(app));
    const answerTo = (label: string) => lines[lines.indexOf(label) + 1];

    expect(answerTo('BUSINESS / LEGAL NAME')).toBe('Acme Money Services LLC');
    expect(answerTo('CONTACT NAME')).toBe('Jordan Sample');
    expect(answerTo('BUSINESS TYPE')).toBe('Convenience store');
    expect(answerTo('HOW THEY FOUND US')).toBe('Referral');
    expect(answerTo('CURRENTLY PROVIDES MONEY SERVICES')).toBe('Yes \x97 Provider X');
    expect(answerTo('PROVIDED IN THE PAST')).toBe('No');
    expect(answerTo('SIGNED BY')).toBe('Jordan Sample \x97 Owner');
  });

  it('leaves the signer\'s IP address and user agent off the document', async () => {
    const text = pdfText(await buildAgentApplicationPdf(app)).join('\n');

    expect(text).toContain('Jordan Sample');
    expect(text).not.toContain('203.0.113.5');
    expect(text).not.toContain('ProbeBrowser');
  });
});
