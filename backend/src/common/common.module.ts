import { Global, Module } from '@nestjs/common';
import { MailService } from './mail.service';
import { HumanVerificationController } from './human-verification.controller';
import { HumanVerificationService } from './human-verification.service';
import { SiteSettingsStore } from './site-settings.store';

@Global()
@Module({
  controllers: [HumanVerificationController],
  providers: [MailService, HumanVerificationService, SiteSettingsStore],
  exports: [MailService, HumanVerificationService, SiteSettingsStore],
})
export class CommonModule {}
