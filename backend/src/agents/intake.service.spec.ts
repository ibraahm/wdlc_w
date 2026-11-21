import { BadRequestException } from '@nestjs/common';
import { AppConfig } from '../config/app-config';
import { MailService } from '../common/mail.service';
import { FormService } from '../cms/form.service';
import { IntakeService } from './intake.service';

type SentMail = { to: string; subject: string; html: string; attachments?: unknown };
const outbox: SentMail[] = [];
let failSending = false;

// An SMTP server that keeps what it is handed, so the real MailService builds the message.
jest.mock('nodemailer', () => ({
  __esModule: true,
  default: {
    createTransport: () => ({
      verify: async () => true,
      sendMail: async (message: SentMail) => {
        if (failSending) throw new Error('smtp down');
        outbox.push(message);
      },
    }),
  },
}));

type FormRow = { id: string; slug: string; name: string; status: string };
type SubmissionRow = { id: string; formId: string; data: string; status: string; createdAt: Date; ip: string | null; userAgent: string | null };

/** In-memory forms and submissions, enough for filing a submission and finding a recent duplicate. */
function fakeDatabase(forms: FormRow[] = []) {
  const submissions: SubmissionRow[] = [];
  return {
    forms,
    submissions,
    form: {
      async upsert({ where, create }: { where: { slug: string }; create: Omit<FormRow, 'id'> }) {
        let form = forms.find((f) => f.slug === where.slug);
        if (!form) {
          form = { id: `form-${forms.length + 1}`, ...create };
          forms.push(form);
        }
        return form;
      },
    },
    formSubmission: {
      async findFirst({ where }: { where: { formId: string; data: string; createdAt: { gte: Date } } }) {
        return submissions.find((s) => s.formId === where.formId && s.data === where.data && s.createdAt >= where.createdAt.gte) ?? null;
      },
      async create({ data }: { data: Pick<SubmissionRow, 'formId' | 'data' | 'ip' | 'userAgent'> }) {
        const row = { id: `sub-${submissions.length + 1}`, status: 'NEW', createdAt: new Date(), ...data };
        submissions.push(row);
        return row;
      },
    },
  };
}

const SEEDED_FORMS = (): FormRow[] => [
  { id: 'form-agent', slug: 'agent-application', name: 'Agent Application', status: 'PUBLISHED' },
];

function setup(forms: FormRow[] = SEEDED_FORMS()) {
  const db = fakeDatabase(forms);
  const config = new AppConfig({ SMTP_HOST: 'smtp.test', AGENT_APPLICATION_NOTIFY_EMAIL: 'apps@wdlc.test' });
  const mail = new MailService(config);
  const service = new IntakeService(new FormService(db as never, { log: () => undefined } as never, mail), mail);
  return { service, db, stored: (i = 0) => JSON.parse(db.submissions[i].data) as Record<string, string> };
}

const META = { ip: '203.0.113.9', userAgent: 'node' };

const application = {
  applicantType: 'BUSINESS',
  firstName: 'Amina',
  lastName: 'Yusuf',
  company: 'Yusuf & Sons <Market>',
  businessStreet: '12 Main St',
  businessCountry: 'United States',
  businessState: 'Georgia',
  businessCity: 'Clarkston',
  businessZip: '30021',
  businessPhone: '+14045550100',
  email: 'amina@example.com',
  howFound: 'Other',
  howFoundOther: 'Radio',
  businessType: 'Grocery',
  productsOffered: 'Money Transmission',
  currentlyProvides: true,
  currentProvider: 'Acme Transfer',
  providedPast: false,
  declinedBefore: false,
  anticipatedDollarVolume: '$50,000 - $100,000',
  totalLocations: '2',
  comments: 'Call after 5pm',
  signatureName: 'Amina Yusuf',
  signatureTitle: 'Owner',
  signatureConsent: true,
  signatureConsentText: 'I agree to sign electronically.',
  signatureClientTimestamp: '2026-11-21T10:00:00.000Z',
  signatureUserAgent: 'Mozilla/5.0 (applicant browser)',
};

beforeEach(() => {
  outbox.length = 0;
  failSending = false;
});

describe('agent application', () => {
  it('files one submission under the agent-application form, readable in the inbox', async () => {
    const { service, db, stored } = setup();

    const result = await service.submitAgentApplication(application, META);

    expect(result).toEqual({ ok: true, id: 'sub-1' });
    expect(db.submissions).toHaveLength(1);
    expect(db.submissions[0]).toMatchObject({ formId: 'form-agent', status: 'NEW' });
    expect(stored()).toEqual({
      name: 'Amina Yusuf',
      email: 'amina@example.com',
      phone: '+14045550100',
      applicantType: 'Business',
      company: 'Yusuf & Sons <Market>',
      businessType: 'Grocery',
      address: '12 Main St · Clarkston, Georgia, 30021 · United States',
      productsOffered: 'Money Transmission',
      anticipatedDollarVolume: '$50,000 - $100,000',
      totalLocations: '2',
      currentlyProvidesMoneyTransfer: 'Yes',
      currentProvider: 'Acme Transfer',
      providedMoneyTransferBefore: 'No',
      declinedOrCancelledBefore: 'No',
      howFound: 'Other: Radio',
      comments: 'Call after 5pm',
      signedBy: 'Amina Yusuf',
      signerTitle: 'Owner',
      signatureConsent: 'I agree to sign electronically.',
    });
  });

  it('keeps the signer IP and browser off the visible answers, on the submission record', async () => {
    const { service, db } = setup();

    await service.submitAgentApplication(application, META);

    expect(db.submissions[0]).toMatchObject({ ip: '203.0.113.9', userAgent: 'Mozilla/5.0 (applicant browser)' });
    expect(db.submissions[0].data).not.toContain('203.0.113.9');
    expect(db.submissions[0].data).not.toContain('Mozilla');
  });

  it('emails the notify address the key fields, escaped, with nothing attached', async () => {
    const { service } = setup();

    await service.submitAgentApplication(application, META);

    expect(outbox).toHaveLength(1);
    const [message] = outbox;
    expect(message.to).toBe('apps@wdlc.test');
    expect(message.subject).toBe('Agent application received: Yusuf & Sons <Market>');
    expect(message.html).toContain('Amina Yusuf');
    expect(message.html).toContain('amina@example.com');
    expect(message.html).toContain('+14045550100');
    expect(message.html).toContain('Yusuf &amp; Sons &lt;Market&gt;');
    expect(message.html).not.toContain('<Market>');
    expect(message.html).toContain('sub-1');
    expect(message).not.toHaveProperty('attachments');
  });

  it('still accepts the application when the notification cannot be sent', async () => {
    const { service, db } = setup();
    failSending = true;

    await expect(service.submitAgentApplication(application, META)).resolves.toEqual({ ok: true, id: 'sub-1' });
    expect(db.submissions).toHaveLength(1);
  });

  it('answers a repeated submit with the first submission, without a second row or email', async () => {
    const { service, db } = setup();

    const first = await service.submitAgentApplication(application, META);
    const second = await service.submitAgentApplication({ ...application, signatureClientTimestamp: '2026-11-21T10:00:05.000Z' }, META);

    expect(second).toEqual(first);
    expect(db.submissions).toHaveLength(1);
    expect(outbox).toHaveLength(1);
  });

  it('creates the form, unpublished, when the database was never seeded with it', async () => {
    const { service, db } = setup([]);

    await service.submitAgentApplication(application, META);

    expect(db.forms).toEqual([expect.objectContaining({ slug: 'agent-application', name: 'Agent Application', status: 'DRAFT' })]);
    expect(db.submissions[0].formId).toBe(db.forms[0].id);
  });

  it.each([
    ['a current provider is claimed but not named', { currentProvider: ' ' }],
    ['a past provider is claimed but not named', { providedPast: true }],
    ['it is not signed', { signatureName: ' ' }],
    ['consent is withheld', { signatureConsent: false }],
  ])('rejects the application when %s, storing nothing', async (_case, change) => {
    const { service, db } = setup();

    await expect(service.submitAgentApplication({ ...application, ...change }, META)).rejects.toThrow(BadRequestException);
    expect(db.submissions).toHaveLength(0);
    expect(outbox).toHaveLength(0);
  });
});
