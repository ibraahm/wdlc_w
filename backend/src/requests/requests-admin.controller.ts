import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser, AdminAuthUser } from '../auth/decorators/current-user.decorator';
import { RequestsService } from './requests.service';
import { AdminAccess } from '../auth/decorators/access.decorator';
import { FIELD } from '../auth/admin-roles';
import { MessageDto, UpdateRequestDto } from './dto/requests.dto';


@AdminAccess(FIELD)
@Controller('admin/requests')
export class RequestsAdminController {
  constructor(private requests: RequestsService) {}

  @Get()
  list(@CurrentUser() user: AdminAuthUser, @Query('status') status?: string) {
    return this.requests.listForOffice(user, status);
  }

  @Get(':id')
  get(@CurrentUser() user: AdminAuthUser, @Param('id') id: string) {
    return this.requests.getForOffice(user, id);
  }

  @Patch(':id')
  update(@CurrentUser() user: AdminAuthUser, @Param('id') id: string, @Body() dto: UpdateRequestDto) {
    return this.requests.updateForOffice(user, id, dto);
  }

  @Post(':id/messages')
  message(@CurrentUser() user: AdminAuthUser, @Param('id') id: string, @Body() dto: MessageDto) {
    return this.requests.officeMessage(user, id, dto.body, user.name);
  }
}
