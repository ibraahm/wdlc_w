import { Module } from '@nestjs/common';
import { BranchStaffService } from './branch-staff.service';

@Module({
  providers: [BranchStaffService],
  exports: [BranchStaffService],
})
export class BranchStaffModule {}
