import { Module } from '@nestjs/common';
import { RegionalModule } from '../regional/regional.module';
import { TrainingService } from './training.service';
import { CertificateService } from './certificate.service';
import { TrainingPortalController } from './training-portal.controller';
import { TrainingAdminController } from './training-admin.controller';

@Module({
  imports: [RegionalModule],
  controllers: [TrainingPortalController, TrainingAdminController],
  providers: [TrainingService, CertificateService],
})
export class TrainingModule {}
