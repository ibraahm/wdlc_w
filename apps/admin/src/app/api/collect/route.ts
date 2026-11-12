import { createCollectHandler } from '@wdlc/shared/analytics/collect-route';
import { backendUrl } from '@/lib/backend';
import { ANALYTICS_INGEST_KEY } from '@/lib/env';

export const POST = createCollectHandler({ portal: 'admin', backendUrl, ingestKey: ANALYTICS_INGEST_KEY });
