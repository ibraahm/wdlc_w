import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { IsBoolean, IsEmail, IsOptional, IsString, MaxLength } from 'class-validator';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RegionalService } from './regional.service';
import { AdminAccess } from '../auth/decorators/access.decorator';
import { COMPLIANCE, OPERATIONS, SUPER_ADMIN_ONLY } from '../auth/admin-roles';

class UpsertOfficeDto {
  @IsOptional() @IsString() @MaxLength(20) code?: string;
  @IsOptional() @IsString() @MaxLength(120) name?: string;
  @IsOptional() @IsString() @MaxLength(400) states?: string;
  @IsOptional() @IsEmail() contactEmail?: string;
  @IsOptional() @IsString() @MaxLength(40) contactPhone?: string;
  @IsOptional() @IsBoolean() active?: boolean;
}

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
