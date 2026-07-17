/**
 * One-time backfill: recompute every agent DD document's status.
 *
 * Statuses are cached on each row and normally refreshed by the nightly cron.
 * After a change to the status/cadence logic (e.g. risk-based recheck
 * intervals) the cached values are stale until that job next runs. This script
 * applies the current logic immediately by invoking the real DDService method
 * inside a Nest application context - no logic is duplicated here.
 *
 * Idempotent: only rows whose computed status differs are written.
 *
 *   npm run backfill:dd   (from the backend workspace)
 */
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { DDService } from '../src/agents/dd.service';

async function main() {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  try {
    const dd = app.get(DDService, { strict: false });
    const { scanned, changed } = await dd.recomputeAllStatuses();
    console.log(`DD status backfill complete: scanned ${scanned}, updated ${changed}.`);
  } finally {
    await app.close();
  }
}

main().catch((e) => {
  console.error('DD status backfill failed:', e);
  process.exit(1);
});
