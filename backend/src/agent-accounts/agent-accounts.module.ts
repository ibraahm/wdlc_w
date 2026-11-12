import { Module } from '@nestjs/common';
import { AgentAccountsService } from './agent-accounts.service';

@Module({
  providers: [AgentAccountsService],
  exports: [AgentAccountsService],
})
export class AgentAccountsModule {}
