import { Body, Controller, Delete, Get, Param, Patch, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { ApplicationsService } from './applications.service';
import { UpdateApplicationStatusDto, UpdateApplicationAddressDto, UpdateApplicationDetailsDto, UpdateApplicantDto } from './dto/application.dto';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser, AdminAuthUser } from '../auth/decorators/current-user.decorator';
import { AdminAccess } from '../auth/decorators/access.decorator';
import { COMPLIANCE, FIELD, OPERATIONS, SUPER_ADMIN_ONLY } from '../auth/admin-roles';

@AdminAccess(OPERATIONS)
@Controller('admin/agent-applications')
export class ApplicationsAdminController {
  constructor(private applications: ApplicationsService) {}

  @Roles(FIELD)
  @Get()
  list(
    @CurrentUser() user: AdminAuthUser,
    @Query('status') status?: string,
    @Query('archived') archived?: string,
  ) {
    return this.applications.listAll(status, user.id, user.role, archived === 'true');
  }

  // Excel of the (role-scoped) queue. Registered before any :id route so
  // "export.xlsx" is never captured as an id.
  @Roles(FIELD)
  @Get('export.xlsx')
  async exportExcel(@CurrentUser() user: AdminAuthUser, @Query('archived') archived: string | undefined, @Res() res: Response) {
    const buf = await this.applications.exportExcel(user.id, user.role, archived === 'true');
    const stamp = new Date().toISOString().slice(0, 10);
    res.set({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="agent-applications-${stamp}.xlsx"`,
      'Content-Length': buf.length,
    });
    res.end(buf);
  }

  @Roles(FIELD)
  @Get(':id/pdf')
  async exportPdf(@Param('id') id: string, @CurrentUser('id') adminId: string, @Res() res: Response) {
    const { pdf, filename } = await this.applications.exportPdf(id, adminId);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': pdf.length,
    });
    res.end(pdf);
  }

  @Roles(COMPLIANCE)
  @Patch(':id/status')
  setStatus(
    @Param('id') id: string,
    @Body() dto: UpdateApplicationStatusDto,
    @CurrentUser('id') adminId: string,
  ) {
    return this.applications.setStatus(id, dto.status, adminId);
  }

  @Roles(OPERATIONS)
  @Patch(':id/address')
  updateAddress(
    @Param('id') id: string,
    @Body() dto: UpdateApplicationAddressDto,
    @CurrentUser('id') adminId: string,
  ) {
    return this.applications.updateAddress(id, dto, adminId);
  }

  @Roles(OPERATIONS)
  @Patch(':id/applicant')
  updateApplicant(
    @Param('id') id: string,
    @Body() dto: UpdateApplicantDto,
    @CurrentUser('id') adminId: string,
  ) {
    return this.applications.updateApplicant(id, dto, adminId);
  }

  @Roles(OPERATIONS)
  @Patch(':id/details')
  updateDetails(
    @Param('id') id: string,
    @Body() dto: UpdateApplicationDetailsDto,
    @CurrentUser('id') adminId: string,
  ) {
    return this.applications.updateDetails(id, dto, adminId);
  }

  @Roles(OPERATIONS)
  @Patch(':id/archive')
  archive(@Param('id') id: string, @CurrentUser('id') adminId: string) {
    return this.applications.archive(id, adminId);
  }

  @Roles(OPERATIONS)
  @Patch(':id/unarchive')
  unarchive(@Param('id') id: string, @CurrentUser('id') adminId: string) {
    return this.applications.unarchive(id, adminId);
  }

  @Roles(COMPLIANCE)
  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser('id') adminId: string) {
    return this.applications.remove(id, adminId);
  }

  // Permanent removal incl. an empty linked DD file. SUPER_ADMIN only; the
  // service refuses if any evidence has been collected.
  @Roles(SUPER_ADMIN_ONLY)
  @Delete(':id/force')
  forceRemove(@Param('id') id: string, @CurrentUser('id') adminId: string) {
    return this.applications.forceRemove(id, adminId);
  }
}
