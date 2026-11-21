import { Global, Module } from '@nestjs/common';
import { MailService } from './mail.service';
import { HumanVerificationController } from './human-verification.controller';
import { HumanVerificationService } from './human-verification.service';

@Global()
@Module({
  controllers: [HumanVerificationController],
  providers: [MailService, HumanVerificationService],
  exports: [MailService, HumanVerificationService],
})
export class CommonModule {}
