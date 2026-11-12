import { Test } from '@nestjs/testing';
import { AuditEntry, AuditService } from '../audit/audit.service';
import { DdDocumentsService } from '../agents/dd-documents.service';
import { PrismaService } from '../prisma/prisma.service';
import { RegionScope } from '../regional/region-scope';
import { RegionalService } from '../regional/regional.service';
import { RiskService } from './risk.service';

const DAY = 24 * 60 * 60 * 1000;
const ADMIN = { id: 'admin-1' } as never;
const rated = (rating: number) => ({ factors: [{ key: 'volume', rating }, { key: 'geography', rating }] });

type Row = Record<string, unknown> & { id: string };

/**
 * In-memory DD file with one onsite-review record (r16) received 120 days ago:
 * within its recheck cadence at LOW risk (12 months), overdue at HIGH (3 months).
 */
async function setup(riskRating: string | null) {
  const file: Row = { id: 'file-1', branchCode: 'ab1234', regionalOfficeId: null, riskRating };
  const docs: Row[] = [
    { id: 'onsite', ddFileId: 'file-1', code: 'r16', present: true, expiry: new Date(Date.now() - 120 * DAY), status: 'OK' },
  ];
  const audited: AuditEntry[] = [];
  const prisma = {
    agentDDFile: {
      findUnique: async ({ where }: { where: { id: string } }) => (where.id === file.id ? { ...file } : null),
      update: async ({ data }: { data: Row }) => Object.assign(file, data),
    },
    agentDocument: {
      findMany: async () => docs.map((d) => ({ ...d })),
      update: async ({ where, data }: { where: { id: string }; data: Row }) =>
        Object.assign(docs.find((d) => d.id === where.id) as Row, data),
    },
    riskAssessment: { create: async ({ data }: { data: Row }) => ({ ...data, id: 'ra-1' }) },
    adminUser: { findUnique: async () => ({ name: 'Rita Risk', email: 'rita@wdlc.test' }) },
  };
  const moduleRef = await Test.createTestingModule({
    providers: [
      RiskService,
      DdDocumentsService,
      { provide: PrismaService, useValue: prisma },
      { provide: AuditService, useValue: { log: (entry: AuditEntry) => void audited.push(entry) } },
      { provide: RegionalService, useValue: { scopeFor: async () => RegionScope.unrestricted() } },
    ],
  })
    .useMocker(() => ({}))
    .compile();
  const ratingChanges = () => audited.filter((e) => e.action === 'agent.dd.risk.change');
  return { service: moduleRef.get(RiskService), file, docs, audited, ratingChanges };
}

describe('RiskService.create', () => {
  it('scores the factors and stores the resulting rating on the DD file', async () => {
    const { service, file } = await setup(null);

    const assessment = await service.create('file-1', rated(1), ADMIN);

    expect(assessment).toMatchObject({ rating: 'LOW', score: 33, assessedBy: 'Rita Risk' });
    expect(file.riskRating).toBe('LOW');
  });

  it('re-derives document statuses when the assessment changes the rating', async () => {
    const { service, file, docs } = await setup('LOW');

    await service.create('file-1', rated(3), ADMIN);

    expect(file.riskRating).toBe('HIGH');
    expect(docs[0].status).toBe('EXPIRED');
  });

  it('audits the rating change next to the assessment itself', async () => {
    const { service, audited, ratingChanges } = await setup('LOW');

    await service.create('file-1', rated(3), ADMIN);

    expect(audited.filter((e) => e.action === 'agent.dd.risk_assessment')).toHaveLength(1);
    expect(ratingChanges()).toEqual([
      expect.objectContaining({ adminId: 'admin-1', entityId: 'file-1', before: { riskRating: 'LOW' }, after: { riskRating: 'HIGH' } }),
    ]);
  });

  it('audits only the assessment when the rating comes out the same', async () => {
    const { service, docs, audited } = await setup('LOW');

    await service.create('file-1', rated(1), ADMIN);

    expect(audited.map((e) => e.action)).toEqual(['agent.dd.risk_assessment']);
    expect(docs[0].status).toBe('OK');
  });
});
