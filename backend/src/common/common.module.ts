import { Global, Module } from '@nestjs/common';
import { MailService } from './mail.service';
import { RefreshTokenService } from './refresh-token.service';
import { HumanVerificationController } from './human-verification.controller';
import { HumanVerificationService } from './human-verification.service';
import { SignerMetadataDiagnostics } from './signer-metadata.diagnostics';

@Global()
@Module({
  controllers: [HumanVerificationController],
  providers: [MailService, RefreshTokenService, HumanVerificationService, SignerMetadataDiagnostics],
  exports: [MailService, RefreshTokenService, HumanVerificationService, SignerMetadataDiagnostics],
})
export class CommonModule {}
