import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { NetworkService } from './network.service';
import { CreateNetworkCountryDto, UpdateNetworkCountryDto } from './dto/network.dto';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser, AdminAuthUser } from '../auth/decorators/current-user.decorator';
import { AdminAccess } from '../auth/decorators/access.decorator';
import { CONTENT, SUPER_ADMIN_AND_MANAGER } from '../auth/admin-roles';

@AdminAccess()
@Controller('cms/network')
export class NetworkController {
  constructor(private network: NetworkService) {}

  @Public()
  @Get()
  list() { return this.network.listPublic(); }

  @Roles(CONTENT)
  @Get('admin')
  listAll() { return this.network.listAll(); }

  @Roles(CONTENT)
  @Post()
  create(@Body() dto: CreateNetworkCountryDto, @CurrentUser() user: AdminAuthUser) {
    return this.network.create(dto, user.id);
  }

  @Roles(CONTENT)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateNetworkCountryDto, @CurrentUser() user: AdminAuthUser) {
    return this.network.update(id, dto, user.id);
  }

  @Roles(SUPER_ADMIN_AND_MANAGER)
  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: AdminAuthUser) {
    return this.network.remove(id, user.id);
  }
}
