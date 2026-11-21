import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AdminAuthService } from './admin-auth.service';
import {
  AdminResetPasswordDto,
  AdminChangePasswordDto,
  AdminSetActiveDto,
  AdminSetRoleDto,
  AdminInviteUserDto,
  MfaTicketDto,
  MfaTicketCodeDto,
  ForgotPasswordDto,
  GoogleLoginDto,
  LoginDto,
  RefreshDto,
} from './dto/admin-auth.dto';
import { ReqMeta, RequestMeta } from '../common/request-meta.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser, AdminAuthUser } from '../auth/decorators/current-user.decorator';
import { HumanVerificationService, humanCheckFailure } from '../common/human-verification.service';
import { AdminAccess } from '../auth/decorators/access.decorator';
import { SUPER_ADMIN_ONLY } from '../auth/admin-roles';

@AdminAccess()
@Controller('admin/auth')
export class AdminAuthController {
  constructor(
    private auth: AdminAuthService,
    private humanVerification: HumanVerificationService,
  ) {}

  @Public()
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @Post('login')
  login(@Body() dto: LoginDto, @ReqMeta() meta: RequestMeta) {
    // Defense in depth for the admin console: rate limiting + account lockout
    // + a server-signed human-verification challenge.
    this.humanVerification.assertHuman(dto, 'admin_login', humanCheckFailure.signIn);
    return this.auth.login(dto.email, dto.password, meta);
  }

  // Second leg of sign-in. The ticket from /login (or /google) already proves the
  // password and human check passed, so no second challenge is asked for here.
  @Public()
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @Post('login/mfa')
  loginMfa(@Body() dto: MfaTicketCodeDto, @ReqMeta() meta: RequestMeta) {
    return this.auth.loginWithCode(dto.ticket, dto.code, meta);
  }

  @Public()
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @Post('login/enroll/setup')
  enrollSetup(@Body() dto: MfaTicketDto) {
    return this.auth.enrollSetup(dto.ticket);
  }

  @Public()
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @Post('login/enroll/confirm')
  enrollConfirm(@Body() dto: MfaTicketCodeDto, @ReqMeta() meta: RequestMeta) {
    return this.auth.enrollConfirm(dto.ticket, dto.code, meta);
  }

  @Public()
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @Post('refresh')
  refresh(@Body() dto: RefreshDto, @ReqMeta() meta: RequestMeta) {
    return this.auth.refresh(dto.refreshToken, meta);
  }

  @Public()
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @Post('google')
  google(@Body() dto: GoogleLoginDto, @ReqMeta() meta: RequestMeta) {
    return this.auth.loginWithGoogle(dto.credential, meta);
  }

  @Public()
  @Throttle({ default: { ttl: 300_000, limit: 3 } })
  @Post('forgot-password')
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    this.humanVerification.assertHuman(dto, 'admin_forgot_password', humanCheckFailure.signIn);
    return this.auth.forgotPassword(dto.email);
  }

  @Public()
  @Post('reset-password')
  resetPassword(@Body() dto: AdminResetPasswordDto) {
    return this.auth.resetPassword(dto.token, dto.newPassword);
  }

  @Get('me')
  me(@CurrentUser() user: AdminAuthUser) {
    return user;
  }

  @Post('logout')
  logout(@Body() dto: RefreshDto, @CurrentUser('id') id: string) {
    return this.auth.logout(dto.refreshToken, id);
  }

  @Post('change-password')
  changePassword(@CurrentUser('id') id: string, @Body() dto: AdminChangePasswordDto) {
    return this.auth.changePassword(id, dto.currentPassword, dto.newPassword);
  }

  // Enrollment happens during sign-in and 2FA can't be turned off, so only the
  // status is exposed here.
  @Get('2fa/status')
  mfaStatus(@CurrentUser('id') id: string) {
    return this.auth.mfaStatus(id);
  }

  @Roles(SUPER_ADMIN_ONLY)
  @Get('users')
  listUsers() {
    return this.auth.listUsers();
  }

  @Roles(SUPER_ADMIN_ONLY)
  @Post('users/invite')
  inviteUser(@Body() dto: AdminInviteUserDto, @CurrentUser('id') id: string) {
    return this.auth.inviteUser(dto, id);
  }

  @Roles(SUPER_ADMIN_ONLY)
  @Patch('users/:id/active')
  setActive(
    @Param('id') targetId: string,
    @Body() dto: AdminSetActiveDto,
    @CurrentUser('id') id: string,
  ) {
    return this.auth.setUserActive(targetId, dto.active, id);
  }

  @Roles(SUPER_ADMIN_ONLY)
  @Patch('users/:id/role')
  setRole(
    @Param('id') targetId: string,
    @Body() dto: AdminSetRoleDto,
    @CurrentUser('id') id: string,
  ) {
    return this.auth.setUserRole(targetId, dto.role, id);
  }

  @Roles(SUPER_ADMIN_ONLY)
  @Post('users/:id/reset-2fa')
  resetMfa(@Param('id') targetId: string, @CurrentUser('id') id: string) {
    return this.auth.resetUserMfa(targetId, id);
  }
}
