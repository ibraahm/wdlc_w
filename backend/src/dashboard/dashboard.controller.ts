import { Controller, Get } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { AdminAccess } from '../auth/decorators/access.decorator';
import { STAFF } from '../auth/admin-roles';

@AdminAccess(STAFF)
@Controller('admin')
export class DashboardController {
  constructor(private dashboard: DashboardService) {}

  @Get('dashboard/summary')
  summary() {
    return this.dashboard.summary();
  }
}
