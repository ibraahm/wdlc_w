import type { MetadataRoute } from 'next';
import { CANVAS_PATH, PREVIEW_PATH } from '@wdlc/shared/pages/canvas';
import { absoluteUrl } from '@/lib/routes';

export default function robots(): MetadataRoute.Robots {
  return {
    // The last two belong to the admin console's page builder.
    rules: [{ userAgent: '*', allow: '/', disallow: ['/api/', CANVAS_PATH, PREVIEW_PATH] }],
    sitemap: absoluteUrl('/sitemap.xml'),
  };
}
