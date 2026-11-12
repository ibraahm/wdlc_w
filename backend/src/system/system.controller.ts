import { Controller, Get } from '@nestjs/common';
import { SystemService } from './system.service';
import { AdminAccess } from '../auth/decorators/access.decorator';
import { SUPER_ADMIN_ONLY } from '../auth/admin-roles';

// SUPER_ADMIN only — exposes a non-secret configuration/health report.
@AdminAccess(SUPER_ADMIN_ONLY)
@Controller('admin/system')
export class SystemController {
  constructor(private system: SystemService) {}

  @Get('status')
  status() {
    return this.system.status();
  }
}
