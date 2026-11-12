import { Module } from '@nestjs/common';
import { RegionalModule } from '../regional/regional.module';
import { LearningService } from './learning.service';
import { CourseAdminService } from './course-admin.service';
import { AssignmentsService } from './assignments.service';
import { TrainingReportsService } from './training-reports.service';
import { CertificateService } from './certificate.service';
import { TrainingPortalController } from './training-portal.controller';
import { TrainingAdminController } from './training-admin.controller';

@Module({
  imports: [RegionalModule],
  controllers: [TrainingPortalController, TrainingAdminController],
  providers: [LearningService, CourseAdminService, AssignmentsService, TrainingReportsService, CertificateService],
})
export class TrainingModule {}
