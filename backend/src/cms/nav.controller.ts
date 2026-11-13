import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { NavService } from './nav.service';
import { CreateNavItemDto, UpdateNavItemDto } from './dto/nav.dto';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser, AdminAuthUser } from '../auth/decorators/current-user.decorator';
import { AdminAccess } from '../auth/decorators/access.decorator';
import { CONTENT, OPERATIONS, SUPER_ADMIN_ONLY } from '../auth/admin-roles';

@AdminAccess()
@Controller('cms/nav')
export class NavController {
  constructor(private nav: NavService) {}

  @Public()
  @Get()
  tree(@Query('location') location?: string) {
    return this.nav.tree(location);
  }

  @Roles(CONTENT)
  @Get('admin')
  treeAdmin(@Query('location') location?: string) {
    return this.nav.treeAll(location);
  }

  @Roles(OPERATIONS)
  @Post()
  create(@Body() dto: CreateNavItemDto, @CurrentUser() user: AdminAuthUser) {
    return this.nav.create(dto, user.id);
  }

  @Roles(OPERATIONS)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateNavItemDto, @CurrentUser() user: AdminAuthUser) {
    return this.nav.update(id, dto, user.id);
  }

  @Roles(SUPER_ADMIN_ONLY)
  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: AdminAuthUser) {
    return this.nav.remove(id, user.id);
  }
}
