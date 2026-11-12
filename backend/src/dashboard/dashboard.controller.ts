import { Controller, Get, NotFoundException, Param, Query } from '@nestjs/common';
import { CurrentUser, AdminAuthUser } from '../auth/decorators/current-user.decorator';
import { DashboardService } from './dashboard.service';
import { AdminAccess } from '../auth/decorators/access.decorator';
import { STAFF } from '../auth/admin-roles';

@AdminAccess(STAFF)
@Controller('admin')
export class DashboardController {
  constructor(private dashboard: DashboardService) {}

  @Get('dashboard/summary')
  summary(@CurrentUser() user: AdminAuthUser) {
    return this.dashboard.summary(user.id, user.role);
  }

  @Get('search')
  search(@Query('q') q: string, @CurrentUser() user: AdminAuthUser) {
    return this.dashboard.search(q ?? '', user.id, user.role);
  }

  @Get('agent-profile/:ddFileId')
  async agentProfile(@Param('ddFileId') ddFileId: string, @CurrentUser() user: AdminAuthUser) {
    const profile = await this.dashboard.agentProfile(ddFileId, user.id, user.role);
    if (!profile) throw new NotFoundException('Agent record not found');
    return profile;
  }
}
