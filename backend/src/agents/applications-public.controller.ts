import { Body, Controller, Logger, Post, Req } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Request } from 'express';
import { ApplicationsService } from './applications.service';
import { CreateApplicationDto } from './dto/application.dto';
import { HumanVerificationService } from '../common/human-verification.service';
import { ReqMeta, RequestMeta } from '../common/request-meta.decorator';
import { AppConfig } from '../config/app-config';
import { SignerMetadataDiagnostics } from '../common/signer-metadata.diagnostics';
import { Public } from '../auth/decorators/public.decorator';

// Unauthenticated "Become an Agent" application intake.
@Controller('agents')
export class ApplicationsPublicController {
  private readonly logger = new Logger(ApplicationsPublicController.name);

  constructor(
    private applications: ApplicationsService,
    private humanVerification: HumanVerificationService,
    private config: AppConfig,
    private signerDiagnostics: SignerMetadataDiagnostics,
  ) {}

  @Public()
  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  @Post('apply')
  async apply(@Body() dto: CreateApplicationDto, @Req() req: Request, @ReqMeta() meta: RequestMeta) {
    if (!this.config.isProd) {
      this.logger.log(
        `agent application submit received: humanTokenPresent=${!!dto.humanVerificationToken} applicantType=${dto.applicantType ?? 'none'} product=${dto.productsOffered ?? 'none'}`,
      );
    }
    const data = this.humanVerification.assertHuman(dto, 'agent_application');
    this.signerDiagnostics.log(`agent apply bodyUaPresent=${!!dto.signatureUserAgent}`, req);
    return this.applications.create(data, meta);
  }
}
