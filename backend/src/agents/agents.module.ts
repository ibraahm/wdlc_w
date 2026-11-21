import { Module } from '@nestjs/common';
import { CmsModule } from '../cms/cms.module';
import { GeocodeService } from './geocode.service';
import { LocationsService } from './locations.service';
import { IntakeService } from './intake.service';
import { AgentsPublicController } from './agents-public.controller';
import { LocationsAdminController } from './locations-admin.controller';
import { IntakeController } from './intake.controller';

@Module({
  imports: [CmsModule],
  controllers: [AgentsPublicController, LocationsAdminController, IntakeController],
  providers: [GeocodeService, LocationsService, IntakeService],
})
export class AgentsModule {}
