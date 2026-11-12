import { createChallengeHandler } from '@wdlc/shared/human-verification/challenge-route';
import { backendUrl } from '@/lib/backend';

export const GET = createChallengeHandler({
  backendUrl,
  logFailure: (path, reason) =>
    console.error(`[backend] ${path} failed: ${reason instanceof Error ? reason.message : String(reason)}`),
});
