import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { CurrentUser, AdminAuthUser } from '../auth/decorators/current-user.decorator';
import { RiskService } from './risk.service';
import { AdminAccess } from '../auth/decorators/access.decorator';
import { FIELD } from '../auth/admin-roles';
import { CreateRiskDto } from './dto/risk.dto';

@AdminAccess(FIELD)
@Controller('admin/agent-dd/:id/risk-assessments')
export class RiskController {
  constructor(private risk: RiskService) {}

  @Get()
  list(@Param('id') id: string, @CurrentUser() user: AdminAuthUser) {
    return this.risk.listForFile(id, user);
  }

  @Post()
  create(@Param('id') id: string, @Body() dto: CreateRiskDto, @CurrentUser() user: AdminAuthUser) {
    return this.risk.create(id, dto, user);
  }
}
