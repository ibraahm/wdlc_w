import { Controller, Get, Query } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { AdminAccess } from '../auth/decorators/access.decorator';
import { STAFF } from '../auth/admin-roles';

@AdminAccess(STAFF)
@Controller('admin/analytics')
export class AnalyticsAdminController {
  constructor(private analytics: AnalyticsService) {}

  @Get('summary')
  summary(@Query('days') days?: string) {
    return this.analytics.summary(days ? Number(days) : 30);
  }
}
