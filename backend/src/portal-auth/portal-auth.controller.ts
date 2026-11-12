import { Body, Controller, Get, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { PortalAuthService } from './portal-auth.service';
import {
  AgentResetPasswordDto,
  AgentChangePasswordDto,
  VerifyEmailDto,
} from './dto/portal-auth.dto';
import { ForgotPasswordDto, GoogleLoginDto, LoginDto, RefreshDto } from '../credential-auth/dto/credential-auth.dto';
import { ReqMeta, RequestMeta } from '../common/request-meta.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { CurrentUser, AgentAuthUser } from '../auth/decorators/current-user.decorator';
import { HumanVerificationService, humanCheckFailure } from '../common/human-verification.service';
import { PortalAccess } from '../auth/decorators/access.decorator';

@PortalAccess()
@Controller('portal/auth')
export class PortalAuthController {
  constructor(
    private auth: PortalAuthService,
    private humanVerification: HumanVerificationService,
  ) {}

  // Public signup removed - portal accounts are issued automatically when an
  // agent application is approved (or a teller application for a branch).

  @Public()
  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  @Post('login')
  async login(@Body() dto: LoginDto, @ReqMeta() meta: RequestMeta) {
    this.humanVerification.assertHuman(dto, 'portal_login', humanCheckFailure.signIn);
    return this.auth.login(dto.email, dto.password, meta);
  }

  @Public()
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @Post('refresh')
  refresh(@Body() dto: RefreshDto, @ReqMeta() meta: RequestMeta) {
    return this.auth.refresh(dto.refreshToken, meta);
  }

  // Google sign-in: authenticates an already-approved account via a Google ID
  // token. No human-verification needed - the token is a cryptographic proof.
  @Public()
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @Post('google')
  google(@Body() dto: GoogleLoginDto, @ReqMeta() meta: RequestMeta) {
    return this.auth.loginWithGoogle(dto.credential, meta);
  }

  @Public()
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @Post('verify-email')
  verifyEmail(@Body() dto: VerifyEmailDto) {
    return this.auth.verifyEmail(dto.token);
  }

  @Public()
  @Throttle({ default: { ttl: 300_000, limit: 3 } })
  @Post('forgot-password')
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    this.humanVerification.assertHuman(dto, 'portal_forgot_password', humanCheckFailure.signIn);
    return this.auth.forgotPassword(dto.email);
  }

  @Public()
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @Post('reset-password')
  resetPassword(@Body() dto: AgentResetPasswordDto) {
    return this.auth.resetPassword(dto.token, dto.newPassword);
  }

  @Get('me')
  me(@CurrentUser() user: AgentAuthUser) {
    return user;
  }

  @Post('logout')
  logout(@Body() dto: RefreshDto, @CurrentUser('id') id: string) {
    return this.auth.logout(dto.refreshToken, id);
  }

  @Post('change-password')
  changePassword(@CurrentUser('id') id: string, @Body() dto: AgentChangePasswordDto, @ReqMeta() meta: RequestMeta) {
    return this.auth.changePassword(id, dto, meta);
  }
}
