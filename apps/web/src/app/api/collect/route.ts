import { createCollectHandler } from '@wdlc/shared/analytics/collect-route';
import { backendUrl } from '@/lib/backend';

export const POST = createCollectHandler({ portal: 'web', backendUrl, ingestKey: process.env.ANALYTICS_INGEST_KEY });
