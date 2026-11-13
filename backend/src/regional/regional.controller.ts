import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RegionalService } from './regional.service';
import { AdminAccess } from '../auth/decorators/access.decorator';
import { COMPLIANCE, OPERATIONS, SUPER_ADMIN_ONLY } from '../auth/admin-roles';
import { UpsertOfficeDto } from './dto/regional.dto';

@AdminAccess()
@Controller('admin/regional-offices')
export class RegionalAdminController {
  constructor(private regional: RegionalService) {}

  @Roles(OPERATIONS)
  @Get()
  list() {
    return this.regional.list();
  }

  @Roles(COMPLIANCE)
  @Post()
  create(@Body() dto: UpsertOfficeDto, @CurrentUser('id') adminId: string) {
    return this.regional.create(dto, adminId);
  }

  @Roles(COMPLIANCE)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpsertOfficeDto, @CurrentUser('id') adminId: string) {
    return this.regional.update(id, dto, adminId);
  }

  @Roles(SUPER_ADMIN_ONLY)
  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser('id') adminId: string) {
    return this.regional.remove(id, adminId);
  }
}
