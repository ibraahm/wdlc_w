import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AuditEntry, AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { ApplicationsService } from './applications.service';

// Admin correction of an application's applicant answers: yes/no follow-ups
// stay consistent with the public form's rules, and the audit trail records
// exactly the fields that changed.
describe('ApplicationsService.updateApplicant', () => {
  const original = {
    id: 'app-1',
    firstName: 'Amina',
    lastName: 'Ali',
    company: 'Ali Grocery',
    email: 'amina@example.com',
    businessPhone: '+14045551234',
    currentlyProvides: true,
    currentProvider: 'Acme Remit',
    currentProviderOther: null,
    providedPast: false,
    pastProvider: null,
    pastProviderOther: null,
    declinedBefore: false,
    declinedExplain: null,
    preferredLanguage: 'English',
    preferredLanguageOther: null,
  };

  /** One stored application, linked to a DD file named after it, plus the audit trail. */
  async function setup() {
    const application: Record<string, unknown> = { ...original };
    const ddFile = { id: 'dd-1', agentName: 'Ali Grocery' };
    const auditTrail: AuditEntry[] = [];
    const prisma = {
      agentApplication: {
        findUnique: async () => ({ ...application, ddFile: { ...ddFile } }),
        update: async ({ data }: { data: Record<string, unknown> }) => Object.assign(application, data),
      },
      agentDDFile: {
        update: async ({ data }: { data: { agentName: string } }) => Object.assign(ddFile, data),
      },
    };
    const moduleRef = await Test.createTestingModule({
      providers: [
        ApplicationsService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuditService, useValue: { log: (entry: AuditEntry) => void auditTrail.push(entry) } },
      ],
    })
      .useMocker(() => ({}))
      .compile();
    return { service: moduleRef.get(ApplicationsService), application, ddFile, auditTrail };
  }

  it('answering "no" clears the follow-up', async () => {
    const { service, application } = await setup();

    await service.updateApplicant('app-1', { currentlyProvides: false }, 'admin-1');

    expect(application).toEqual({ ...original, currentlyProvides: false, currentProvider: null });
  });

  it('answering "yes" requires the follow-up', async () => {
    const { service, application } = await setup();

    await expect(service.updateApplicant('app-1', { declinedBefore: true }, 'admin-1')).rejects.toThrow(BadRequestException);
    expect(application).toEqual(original);
  });

  it('"yes" with its follow-up saves both', async () => {
    const { service, application } = await setup();

    await service.updateApplicant('app-1', { declinedBefore: true, declinedExplain: '  Closed by bank in 2019 ' }, 'admin-1');

    expect(application).toEqual({ ...original, declinedBefore: true, declinedExplain: 'Closed by bank in 2019' });
  });

  it('a follow-up sent alone applies to the stored "yes"', async () => {
    const { service, application } = await setup();

    await service.updateApplicant('app-1', { currentProvider: 'Better Remit' }, 'admin-1');

    expect(application).toEqual({ ...original, currentProvider: 'Better Remit' });
  });

  it('"Other" language must be named; a listed language clears the other-name', async () => {
    const { service, application } = await setup();
    application.preferredLanguageOther = 'Oromo';

    await expect(service.updateApplicant('app-1', { preferredLanguage: 'Other' }, 'admin-1')).rejects.toThrow('Name the preferred language');
    await service.updateApplicant('app-1', { preferredLanguage: 'Somali', preferredLanguageOther: 'ignored' }, 'admin-1');

    expect(application).toMatchObject({ preferredLanguage: 'Somali', preferredLanguageOther: null });
  });

  it('audits only the touched fields, with their previous values', async () => {
    const { service, auditTrail } = await setup();

    await service.updateApplicant('app-1', { businessPhone: '+14045559999' }, 'admin-1');

    expect(auditTrail).toEqual([
      expect.objectContaining({
        action: 'agent.application.applicant.update',
        adminId: 'admin-1',
        before: { businessPhone: '+14045551234' },
        after: { businessPhone: '+14045559999' },
      }),
    ]);
  });

  it('no changes means nothing is stored and no audit entry', async () => {
    const { service, application, auditTrail } = await setup();

    await service.updateApplicant('app-1', {}, 'admin-1');

    expect(application).toEqual(original);
    expect(auditTrail).toEqual([]);
  });
});
