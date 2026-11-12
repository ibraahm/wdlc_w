import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { PartnerService } from './partner.service';
import { CreatePartnerDto, UpdatePartnerDto } from './dto/partner.dto';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser, AdminAuthUser } from '../auth/decorators/current-user.decorator';
import { AdminAccess } from '../auth/decorators/access.decorator';
import { CONTENT, SUPER_ADMIN_AND_MANAGER } from '../auth/admin-roles';

@AdminAccess()
@Controller('cms/partners')
export class PartnerController {
  constructor(private partners: PartnerService) {}

  @Public()
  @Get()
  listPublic() {
    return this.partners.listPublic();
  }

  @Roles(CONTENT)
  @Get('admin')
  listAll() {
    return this.partners.listAll();
  }

  @Roles(CONTENT)
  @Post()
  create(@Body() dto: CreatePartnerDto, @CurrentUser() user: AdminAuthUser) {
    return this.partners.create(dto, user.id);
  }

  @Roles(CONTENT)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdatePartnerDto, @CurrentUser() user: AdminAuthUser) {
    return this.partners.update(id, dto, user.id);
  }

  @Roles(SUPER_ADMIN_AND_MANAGER)
  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: AdminAuthUser) {
    return this.partners.remove(id, user.id);
  }
}
