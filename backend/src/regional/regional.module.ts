import { Module } from '@nestjs/common';
import { RegionalService } from './regional.service';
import { RegionalAdminController } from './regional.controller';

@Module({
  controllers: [RegionalAdminController],
  providers: [RegionalService],
  exports: [RegionalService],
})
export class RegionalModule {}
