import { Controller, Get, Query } from '@nestjs/common';
import { HumanVerificationService } from './human-verification.service';
import { Public } from '../auth/decorators/public.decorator';

@Controller('human-verification')
export class HumanVerificationController {
  constructor(private readonly humanVerification: HumanVerificationService) {}

  // Issues the captcha challenge shown on public forms before login.
  @Public()
  @Get('challenge')
  challenge(@Query('context') context = 'default') {
    return this.humanVerification.createChallenge(context);
  }
}
