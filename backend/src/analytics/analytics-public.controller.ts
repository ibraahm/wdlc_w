import { Body, Controller, Get, HttpCode, Post, Req } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { AppConfig } from '../config/app-config';
import { Public } from '../auth/decorators/public.decorator';
import { AnalyticsService } from './analytics.service';
import { GeoService } from './geo.service';
import { CollectDto } from './dto/collect.dto';
import {
  countryFromHeaders,
  regionFromHeaders,
  cityFromHeaders,
  hashIp,
  normalizePath,
} from './geo.util';

// Ingestion endpoint for the per-app visit beacons. Each app's same-origin
// /api/collect route forwards here server-side with the edge geo headers and
// the resolved client IP, authenticated by a shared ingest key (when set).
@Controller('analytics')
export class AnalyticsPublicController {
  constructor(
    private analytics: AnalyticsService,
    private geo: GeoService,
    private config: AppConfig,
  ) {}

  // When ANALYTICS_INGEST_KEY is configured, only callers holding it (our app
  // servers) may use these endpoints — keeps them from being poisoned.
  private fromTrustedApp(req: Request): boolean {
    const expected = this.config.analyticsIngestKey;
    return !expected || req.headers['x-analytics-key'] === expected;
  }

  // The app servers pass the browser's address along, since req.ip is theirs.
  private visitorIp(req: Request): string | undefined {
    return (req.headers['x-visitor-ip'] as string | undefined) || req.ip;
  }

  @Public()
  @Throttle({ default: { ttl: 60_000, limit: 120 } })
  @Post('collect')
  @HttpCode(204)
  async collect(@Body() dto: CollectDto, @Req() req: Request): Promise<void> {
    if (!this.fromTrustedApp(req)) return;
    const forwardedIp = this.visitorIp(req);

    // Prefer the trusted CDN/edge geo header; fall back to an offline MaxMind
    // lookup (if configured) so country is populated even without a CDN.
    let country = countryFromHeaders(req.headers, this.config.geoCountryHeader);
    let region = regionFromHeaders(req.headers);
    let city = cityFromHeaders(req.headers);
    if (!country) {
      const geo = await this.geo.lookup(forwardedIp);
      country = geo.country;
      region = region ?? geo.region;
      city = city ?? geo.city;
    }

    await this.analytics.record({
      portal: dto.portal,
      path: normalizePath(dto.path),
      country,
      region,
      city,
      ipHash: hashIp(forwardedIp, this.config.analyticsIpSalt),
      referrer: dto.referrer ? dto.referrer.slice(0, 512) : null,
      userAgent: (req.headers['user-agent'] as string | undefined)?.slice(0, 512) ?? null,
    });
  }

  // Visitor country for the public site (preselecting their corridor, ordering
  // facts). Called server-side by the web app's /api/visitor-country route with
  // the client IP; returns only the ISO country code, nothing is stored.
  @Public()
  @Throttle({ default: { ttl: 60_000, limit: 120 } })
  @Get('geo')
  async geoCountry(@Req() req: Request): Promise<{ country: string | null }> {
    if (!this.fromTrustedApp(req)) return { country: null };
    const country = countryFromHeaders(req.headers, this.config.geoCountryHeader);
    if (country) return { country };
    return { country: (await this.geo.lookup(this.visitorIp(req))).country };
  }
}
