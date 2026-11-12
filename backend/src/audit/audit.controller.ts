import { Controller, Get, Query } from '@nestjs/common';
import { AuditService } from './audit.service';
import { Roles } from '../auth/decorators/roles.decorator';
import { AdminAccess } from '../auth/decorators/access.decorator';
import { COMPLIANCE_AND_AUDIT } from '../auth/admin-roles';

// Audit is admin-only
@AdminAccess()
@Controller('admin/audit')
export class AuditController {
  constructor(private audit: AuditService) {}

  @Roles(COMPLIANCE_AND_AUDIT)
  @Get()
  list(
    @Query('entity') entity?: string,
    @Query('adminId') adminId?: string,
    @Query('agentId') agentId?: string,
    @Query('action') action?: string,
    @Query('actorType') actorType?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('take') take?: string,
    @Query('skip') skip?: string,
  ) {
    return this.audit.list({
      entity,
      adminId,
      agentId,
      action,
      actorType,
      from,
      to,
      take: take ? parseInt(take, 10) : undefined,
      skip: skip ? parseInt(skip, 10) : undefined,
    });
  }
}
