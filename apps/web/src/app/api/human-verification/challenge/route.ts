import { createChallengeHandler } from '@wdlc/shared/human-verification/challenge-route';
import { backendUrl, logBackendFailure } from '@/lib/backend';

export const GET = createChallengeHandler({ backendUrl, logFailure: logBackendFailure });
