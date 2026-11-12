import { Global, Module } from '@nestjs/common';
import { MailService } from './mail.service';
import { HumanVerificationController } from './human-verification.controller';
import { HumanVerificationService } from './human-verification.service';
import { SignerMetadataDiagnostics } from './signer-metadata.diagnostics';

@Global()
@Module({
  controllers: [HumanVerificationController],
  providers: [MailService, HumanVerificationService, SignerMetadataDiagnostics],
  exports: [MailService, HumanVerificationService, SignerMetadataDiagnostics],
})
export class CommonModule {}
