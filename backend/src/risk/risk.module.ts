import { Module } from '@nestjs/common';
import { RegionalModule } from '../regional/regional.module';
import { RiskService } from './risk.service';
import { RiskController } from './risk.controller';

@Module({
  imports: [RegionalModule],
  controllers: [RiskController],
  providers: [RiskService],
})
export class RiskModule {}
