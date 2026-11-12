import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RequestsService } from './requests.service';
import { PortalAccess } from '../auth/decorators/access.decorator';
import { CreateRequestDto, MessageDto } from './dto/requests.dto';


@PortalAccess()
@Controller('portal/requests')
export class RequestsPortalController {
  constructor(private requests: RequestsService) {}

  @Get()
  list(@CurrentUser('id') agentId: string) {
    return this.requests.listForAgent(agentId);
  }

  @Post()
  create(@CurrentUser('id') agentId: string, @Body() dto: CreateRequestDto) {
    return this.requests.createForAgent(agentId, dto);
  }

  @Get(':id')
  get(@CurrentUser('id') agentId: string, @Param('id') id: string) {
    return this.requests.getForAgent(agentId, id);
  }

  @Post(':id/messages')
  message(@CurrentUser('id') agentId: string, @Param('id') id: string, @Body() dto: MessageDto) {
    return this.requests.agentMessage(agentId, id, dto.body);
  }
}
