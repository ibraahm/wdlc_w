import { Module } from '@nestjs/common';
import { RegionalModule } from '../regional/regional.module';
import { DashboardService } from './dashboard.service';
import { DashboardController } from './dashboard.controller';

@Module({
  imports: [RegionalModule],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
