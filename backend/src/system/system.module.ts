import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { SystemController } from './system.controller';
import { SystemService } from './system.service';

@Module({
  imports: [PassportModule],
  controllers: [SystemController],
  providers: [SystemService],
})
export class SystemModule {}
