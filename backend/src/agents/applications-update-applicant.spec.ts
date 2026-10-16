import { BadRequestException } from '@nestjs/common';
import { ApplicationsService } from './applications.service';

// Admin correction of an application's applicant answers: yes/no follow-ups
// stay consistent with the public form's rules, and the audit trail records
// exactly the fields that changed.
describe('ApplicationsService.updateApplicant', () => {
  const base = {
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
    ddFile: null,
  };

  let prisma: { agentApplication: { findUnique: jest.Mock; update: jest.Mock }; agentDDFile: { update: jest.Mock } };
  let audit: { log: jest.Mock };
  let service: ApplicationsService;

  beforeEach(() => {
    prisma = {
      agentApplication: {
        findUnique: jest.fn().mockResolvedValue(base),
        update: jest.fn().mockImplementation(({ data }) => Promise.resolve({ ...base, ...data })),
      },
      agentDDFile: { update: jest.fn() },
    };
    audit = { log: jest.fn().mockResolvedValue(undefined) };
    service = new ApplicationsService(prisma as never, audit as never, {} as never, {} as never, {} as never, {} as never);
  });

  const savedData = () => prisma.agentApplication.update.mock.calls[0][0].data;

  it('answering "no" clears the follow-up', async () => {
    await service.updateApplicant('app-1', { currentlyProvides: false }, 'admin-1');
    expect(savedData()).toEqual({ currentlyProvides: false, currentProvider: null, currentProviderOther: null });
  });

  it('answering "yes" requires the follow-up', async () => {
    await expect(service.updateApplicant('app-1', { declinedBefore: true }, 'admin-1')).rejects.toThrow(BadRequestException);
    expect(prisma.agentApplication.update).not.toHaveBeenCalled();
  });

  it('"yes" with its follow-up saves both', async () => {
    await service.updateApplicant('app-1', { declinedBefore: true, declinedExplain: '  Closed by bank in 2019 ' }, 'admin-1');
    expect(savedData()).toEqual({ declinedBefore: true, declinedExplain: 'Closed by bank in 2019' });
  });

  it('a follow-up sent alone applies to the stored "yes"', async () => {
    await service.updateApplicant('app-1', { currentProvider: 'Better Remit' }, 'admin-1');
    expect(savedData()).toEqual({ currentProvider: 'Better Remit' });
  });

  it('"Other" language must be named; a listed language clears the other-name', async () => {
    await expect(service.updateApplicant('app-1', { preferredLanguage: 'Other' }, 'admin-1')).rejects.toThrow('Name the preferred language');
    await service.updateApplicant('app-1', { preferredLanguage: 'Somali', preferredLanguageOther: 'ignored' }, 'admin-1');
    expect(savedData()).toEqual({ preferredLanguage: 'Somali', preferredLanguageOther: null });
  });

  it('audits only the touched fields, with their previous values', async () => {
    await service.updateApplicant('app-1', { businessPhone: '+14045559999' }, 'admin-1');
    expect(audit.log).toHaveBeenCalledWith(expect.objectContaining({
      action: 'agent.application.applicant.update',
      before: { businessPhone: '+14045551234' },
      after: { businessPhone: '+14045559999' },
    }));
  });

  it('no changes means no write and no audit entry', async () => {
    await service.updateApplicant('app-1', {}, 'admin-1');
    expect(prisma.agentApplication.update).not.toHaveBeenCalled();
    expect(audit.log).not.toHaveBeenCalled();
  });
});
