import { Body, Controller, Logger, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { IntakeService } from './intake.service';
import { CreateApplicationDto } from './dto/application.dto';
import { HumanVerificationService } from '../common/human-verification.service';
import { ReqMeta, RequestMeta } from '../common/request-meta.decorator';
import { AppConfig } from '../config/app-config';
import { Public } from '../auth/decorators/public.decorator';

// The unauthenticated "Become an Agent" form on the public website.
@Controller('agents')
export class IntakeController {
  private readonly logger = new Logger(IntakeController.name);

  constructor(
    private intake: IntakeService,
    private humanVerification: HumanVerificationService,
    private config: AppConfig,
  ) {}

  @Public()
  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  @Post('apply')
  async apply(@Body() dto: CreateApplicationDto, @ReqMeta() meta: RequestMeta) {
    if (!this.config.isProd) {
      this.logger.log(
        `agent application submit received: humanTokenPresent=${!!dto.humanVerificationToken} applicantType=${dto.applicantType ?? 'none'} product=${dto.productsOffered ?? 'none'}`,
      );
    }
    const data = this.humanVerification.assertHuman(dto, 'agent_application');
    return this.intake.submitAgentApplication(data, meta);
  }
}
