import { Controller, Get } from '@nestjs/common';
import { AgentsService } from './agents.service';
import { AdminAccess } from '../auth/decorators/access.decorator';
import { COMPLIANCE } from '../auth/admin-roles';

// Admin read of agent portal accounts (used by training assignment pickers).
@AdminAccess(COMPLIANCE)
@Controller('admin/agents')
export class AgentsAdminController {
  constructor(private agents: AgentsService) {}

  @Get()
  list() {
    return this.agents.listAllForAdmin();
  }
}
