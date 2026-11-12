import { Module } from '@nestjs/common';
import { RegionalModule } from '../regional/regional.module';
import { RequestsService } from './requests.service';
import { RequestsAdminController } from './requests-admin.controller';

@Module({
  imports: [RegionalModule],
  controllers: [RequestsAdminController],
  providers: [RequestsService],
})
export class RequestsModule {}
