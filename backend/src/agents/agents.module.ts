import { Module } from '@nestjs/common';
import { GeocodeService } from './geocode.service';
import { LocationsService } from './locations.service';
import { ApplicationsService } from './applications.service';
import { DdFilesService } from './dd-files.service';
import { DdDocumentsService } from './dd-documents.service';
import { DdSignaturesService } from './dd-signatures.service';
import { DdPortalUsersService } from './dd-portal-users.service';
import { DDCronService } from './dd-cron.service';
import { AgentsPublicController } from './agents-public.controller';
import { LocationsAdminController } from './locations-admin.controller';
import { ApplicationsPublicController } from './applications-public.controller';
import { ApplicationsAdminController } from './applications-admin.controller';
import { DDAdminController } from './dd-admin.controller';
import { TellersService } from './tellers.service';
import { TellersPublicController, TellersAdminController } from './tellers.controller';
import { RegionalModule } from '../regional/regional.module';
import { AgentAccountsModule } from '../agent-accounts/agent-accounts.module';

@Module({
  imports: [RegionalModule, AgentAccountsModule],
  controllers: [
    AgentsPublicController,
    LocationsAdminController,
    ApplicationsPublicController,
    ApplicationsAdminController,
    DDAdminController,
    TellersPublicController,
    TellersAdminController,
  ],
  providers: [
    GeocodeService,
    LocationsService,
    ApplicationsService,
    DdFilesService,
    DdDocumentsService,
    DdSignaturesService,
    DdPortalUsersService,
    DDCronService,
    TellersService,
  ],
  exports: [DdDocumentsService],
})
export class AgentsModule {}
