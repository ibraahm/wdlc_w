import { Body, Controller, ForbiddenException, Logger, Post, Req } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Request } from 'express';
import { ApplicationsService } from './applications.service';
import { CreateApplicationDto } from './dto/application.dto';
import { HumanVerificationService, HUMAN_CHECK_FAILED } from '../common/human-verification.service';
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
  async apply(@Body() dto: CreateApplicationDto, @Req() req: Request) {
    if (!this.config.isProd) {
      this.logger.log(
        `agent application submit received: humanTokenPresent=${!!dto.humanVerificationToken} applicantType=${dto.applicantType ?? 'none'} product=${dto.productsOffered ?? 'none'}`,
      );
    }
    const ok = this.humanVerification.verify(
      dto.humanVerificationToken,
      dto.humanVerificationAnswer,
      'agent_application',
    );
    if (!ok) throw new ForbiddenException(HUMAN_CHECK_FAILED);
    const {
      humanVerificationToken: _humanVerificationToken,
      humanVerificationAnswer: _humanVerificationAnswer,
      ...data
    } = dto;
    // Use req.ip, which Express derives from X-Forwarded-For under the
    // `trust proxy` setting configured in main.ts (production). Parsing the
    // raw header here is both redundant and unsafe — the left-most XFF entry
    // is client-spoofable. This matches how every other controller logs IPs.
    this.signerDiagnostics.log(`agent apply bodyUaPresent=${!!dto.signatureUserAgent}`, req);
    return this.applications.create(data, {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }
}
