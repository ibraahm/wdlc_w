import { Global, Module } from '@nestjs/common';
import { MailService } from './mail.service';
import { HumanVerificationController } from './human-verification.controller';
import { HumanVerificationService } from './human-verification.service';
import { SiteSettingsStore } from './site-settings.store';
import { BrandAssets } from './brand-assets.service';
import { SignerMetadataDiagnostics } from './signer-metadata.diagnostics';

@Global()
@Module({
  controllers: [HumanVerificationController],
  providers: [MailService, HumanVerificationService, SignerMetadataDiagnostics, SiteSettingsStore, BrandAssets],
  exports: [MailService, HumanVerificationService, SignerMetadataDiagnostics, SiteSettingsStore, BrandAssets],
})
export class CommonModule {}
