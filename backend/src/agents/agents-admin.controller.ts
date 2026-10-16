import { Controller, Get, UseGuards } from '@nestjs/common';
import { AgentsService } from './agents.service';
import { AdminJwtAuthGuard } from '../admin-auth/admin-jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

// Admin read of agent portal accounts (used by training assignment pickers).
@UseGuards(AdminJwtAuthGuard, RolesGuard)
@Roles('SUPER_ADMIN', 'COMPLIANCE_OFFICER')
@Controller('admin/agents')
export class AgentsAdminController {
  constructor(private agents: AgentsService) {}

  @Get()
  list() {
    return this.agents.listAllForAdmin();
  }
}
