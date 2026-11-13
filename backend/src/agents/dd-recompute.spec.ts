import { Test } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { DdDocumentsService } from './dd-documents.service';

const DAY = 24 * 60 * 60 * 1000;
const NOW = new Date('2026-06-15T12:00:00Z');
const daysAgo = (n: number) => new Date(NOW.getTime() - n * DAY);
const daysAhead = (n: number) => new Date(NOW.getTime() + n * DAY);

type Doc = { id: string; ddFileId: string; code: string; present: boolean; expiry: Date | null; status: string };

/**
 * In-memory stand-in for the two tables the nightly recompute touches. `docs`
 * is the table: specs assert on the statuses left in it. `beforeWrite` runs
 * between the read and the writes, to simulate a concurrent edit.
 */
async function setup(docs: Doc[], files: { id: string; riskRating: string | null }[], beforeWrite: () => void = () => undefined) {
  const batchSizes: number[] = [];
  const prisma = {
    agentDocument: {
      findMany: async () => docs.filter((d) => d.status !== 'NA').map((d) => ({ ...d })),
      // Like Prisma, returns a deferred operation that only runs inside $transaction.
      updateMany: (args: { where: { id: { in: string[] }; status: string }; data: { status: string } }) => () => {
        batchSizes.push(args.where.id.in.length);
        const hit = docs.filter((d) => args.where.id.in.includes(d.id) && d.status === args.where.status);
        hit.forEach((d) => Object.assign(d, args.data));
        return { count: hit.length };
      },
    },
    agentDDFile: { findMany: async () => files },
    $transaction: async (ops: (() => { count: number })[]) => {
      beforeWrite();
      return ops.map((op) => op());
    },
  };
  const moduleRef = await Test.createTestingModule({ providers: [DdDocumentsService, { provide: PrismaService, useValue: prisma }] })
    .useMocker(() => ({}))
    .compile();
  const service = moduleRef.get(DdDocumentsService);
  const statuses = () => Object.fromEntries(docs.map((d) => [d.id, d.status]));
  return { service, docs, statuses, batchSizes };
}

describe('DdDocumentsService.recomputeAllStatuses', () => {
  beforeAll(() => {
    jest.useFakeTimers().setSystemTime(NOW);
  });
  afterAll(() => {
    jest.useRealTimers();
  });

  it('moves each document to the status its dates now imply and leaves the rest alone', async () => {
    const { service, statuses } = await setup(
      [
        // r1 is expiry-based: a past expiry flips OK → EXPIRED.
        { id: 'a', ddFileId: 'f1', code: 'r1', present: true, expiry: daysAgo(5), status: 'OK' },
        { id: 'b', ddFileId: 'f2', code: 'r1', present: true, expiry: daysAgo(40), status: 'OK' },
        // Not present any more: OK → MISSING.
        { id: 'c', ddFileId: 'f1', code: 'r5', present: false, expiry: null, status: 'OK' },
        // Far-future expiry stays OK.
        { id: 'd', ddFileId: 'f1', code: 'r1', present: true, expiry: daysAhead(365), status: 'OK' },
        // Not-applicable documents are never recomputed.
        { id: 'e', ddFileId: 'f1', code: 'r1', present: false, expiry: null, status: 'NA' },
      ],
      [{ id: 'f1', riskRating: 'LOW' }, { id: 'f2', riskRating: 'LOW' }],
    );

    const result = await service.recomputeAllStatuses();

    expect(result).toEqual({ scanned: 4, changed: 3 });
    expect(statuses()).toEqual({ a: 'EXPIRED', b: 'EXPIRED', c: 'MISSING', d: 'OK', e: 'NA' });
  });

  it('applies the risk-based recheck cadence from each file', async () => {
    // r16 (onsite review) rechecks every 3 months for HIGH risk, 12 for LOW.
    const received = daysAgo(120);
    const { service, statuses } = await setup(
      [
        { id: 'high', ddFileId: 'fh', code: 'r16', present: true, expiry: received, status: 'OK' },
        { id: 'low', ddFileId: 'fl', code: 'r16', present: true, expiry: received, status: 'OK' },
      ],
      [{ id: 'fh', riskRating: 'HIGH' }, { id: 'fl', riskRating: 'LOW' }],
    );

    const result = await service.recomputeAllStatuses();

    expect(result.changed).toBe(1);
    expect(statuses()).toEqual({ high: 'EXPIRED', low: 'OK' });
  });

  it('writes nothing when no status changes', async () => {
    const { service, batchSizes } = await setup(
      [{ id: 'd', ddFileId: 'f1', code: 'r1', present: true, expiry: daysAhead(365), status: 'OK' }],
      [{ id: 'f1', riskRating: 'LOW' }],
    );

    expect(await service.recomputeAllStatuses()).toEqual({ scanned: 1, changed: 0 });
    expect(batchSizes).toEqual([]);
  });

  // Postgres caps bind parameters per statement, so a backlog must be split.
  it('updates a large backlog in batches of at most 1000 ids', async () => {
    const docs = Array.from({ length: 2500 }, (_, i) => ({
      id: `d${i}`, ddFileId: 'f1', code: 'r1', present: true, expiry: daysAgo(5), status: 'OK',
    }));
    const { service, batchSizes } = await setup(docs, [{ id: 'f1', riskRating: 'LOW' }]);

    expect(await service.recomputeAllStatuses()).toEqual({ scanned: 2500, changed: 2500 });
    expect(docs.every((d) => d.status === 'EXPIRED')).toBe(true);
    expect(Math.max(...batchSizes)).toBeLessThanOrEqual(1000);
  });

  it('does not overwrite a document an admin changed mid-run', async () => {
    const docs: Doc[] = [{ id: 'a', ddFileId: 'f1', code: 'r1', present: true, expiry: daysAgo(5), status: 'OK' }];
    const { service, statuses } = await setup(docs, [{ id: 'f1', riskRating: 'LOW' }], () => {
      docs[0].status = 'NA';
    });

    expect(await service.recomputeAllStatuses()).toEqual({ scanned: 1, changed: 0 });
    expect(statuses()).toEqual({ a: 'NA' });
  });
});
