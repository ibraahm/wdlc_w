import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Request } from 'express';
import { AdminAuthService } from './admin-auth.service';
import {
  AdminLoginDto,
  AdminCreateUserDto,
  AdminRefreshDto,
  AdminForgotPasswordDto,
  AdminResetPasswordDto,
  AdminChangePasswordDto,
  AdminSetActiveDto,
  SetUserRegionDto,
  AdminInviteUserDto,
  AdminGoogleLoginDto,
  MfaTicketDto,
  MfaTicketCodeDto,
} from './dto/admin-auth.dto';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser, AuthUser } from '../auth/decorators/current-user.decorator';
import { AdminJwtAuthGuard } from './admin-jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { HumanVerificationService } from '../common/human-verification.service';
import { ForbiddenException } from '@nestjs/common';

// All routes use the admin JWT guard; RolesGuard enforces the @Roles() on
// user-management endpoints (without it those decorators are inert).
@UseGuards(AdminJwtAuthGuard, RolesGuard)
@Controller('admin/auth')
export class AdminAuthController {
  constructor(
    private auth: AdminAuthService,
    private humanVerification: HumanVerificationService,
  ) {}

  // ── Public endpoints ──────────────────────────────────────────────────────

  @Public()
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @Post('login')
  login(@Body() dto: AdminLoginDto, @Req() req: Request) {
    // Defense in depth for the admin portal: rate limiting + account lockout
    // + a server-signed human-verification challenge.
    if (!this.humanVerification.verify(dto.humanVerificationToken, dto.humanVerificationAnswer, 'admin_login'))
      throw new ForbiddenException('Security check failed. Please answer the verification question.');
    return this.auth.login(dto.email, dto.password, req.ip, req.headers['user-agent']);
  }

  // Second leg of sign-in. The ticket from /login (or /google) already proves the
  // password and human check passed, so no second challenge is asked for here.
  @Public()
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @Post('login/mfa')
  loginMfa(@Body() dto: MfaTicketCodeDto, @Req() req: Request) {
    return this.auth.loginWithCode(dto.ticket, dto.code, req.ip, req.headers['user-agent']);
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
  enrollConfirm(@Body() dto: MfaTicketCodeDto, @Req() req: Request) {
    return this.auth.enrollConfirm(dto.ticket, dto.code, req.ip, req.headers['user-agent']);
  }

  @Public()
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @Post('refresh')
  refresh(@Body() dto: AdminRefreshDto, @Req() req: Request) {
    return this.auth.refresh(dto.refreshToken, req.ip, req.headers['user-agent']);
  }

  @Public()
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @Post('google')
  google(@Body() dto: AdminGoogleLoginDto, @Req() req: Request) {
    return this.auth.loginWithGoogle(dto.credential, req.ip, req.headers['user-agent']);
  }

  @Public()
  @Throttle({ default: { ttl: 300_000, limit: 3 } })
  @Post('forgot-password')
  forgotPassword(@Body() dto: AdminForgotPasswordDto) {
    if (!this.humanVerification.verify(dto.humanVerificationToken, dto.humanVerificationAnswer, 'admin_forgot_password'))
      throw new ForbiddenException('Security check failed. Please answer the verification question.');
    return this.auth.forgotPassword(dto.email);
  }

  @Public()
  @Post('reset-password')
  resetPassword(@Body() dto: AdminResetPasswordDto) {
    return this.auth.resetPassword(dto.token, dto.newPassword);
  }

  // ── Authenticated endpoints ───────────────────────────────────────────────

  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return user;
  }

  @Post('logout')
  logout(@Body() dto: AdminRefreshDto, @CurrentUser('id') id: string) {
    return this.auth.logout(dto.refreshToken, id);
  }

  @Post('change-password')
  changePassword(@CurrentUser('id') id: string, @Body() dto: AdminChangePasswordDto) {
    return this.auth.changePassword(id, dto.currentPassword, dto.newPassword);
  }

  // ── Two-factor (authenticator app) ────────────────────────────────────────
  // Enrollment happens during sign-in and 2FA can't be turned off, so only the
  // status is exposed here.
  @Get('2fa/status')
  mfaStatus(@CurrentUser('id') id: string) {
    return this.auth.mfaStatus(id);
  }

  // ── SUPER_ADMIN only ──────────────────────────────────────────────────────

  @Roles('SUPER_ADMIN')
  @Get('users')
  listUsers() {
    return this.auth.listUsers();
  }

  @Roles('SUPER_ADMIN')
  @Post('users/invite')
  inviteUser(@Body() dto: AdminInviteUserDto, @CurrentUser('id') id: string) {
    return this.auth.inviteUser(dto, id);
  }

  @Roles('SUPER_ADMIN')
  @Post('users')
  createUser(@Body() dto: AdminCreateUserDto, @CurrentUser('id') id: string) {
    return this.auth.createUser(dto, id);
  }

  @Roles('SUPER_ADMIN')
  @Patch('users/:id/active')
  setActive(
    @Param('id') targetId: string,
    @Body() dto: AdminSetActiveDto,
    @CurrentUser('id') id: string,
  ) {
    return this.auth.setUserActive(targetId, dto.active, id);
  }

  @Roles('SUPER_ADMIN')
  @Post('users/:id/reset-2fa')
  resetMfa(@Param('id') targetId: string, @CurrentUser('id') id: string) {
    return this.auth.resetUserMfa(targetId, id);
  }

  @Roles('SUPER_ADMIN')
  @Patch('users/:id/region')
  setRegion(
    @Param('id') targetId: string,
    @Body() dto: SetUserRegionDto,
    @CurrentUser('id') id: string,
  ) {
    return this.auth.setUserRegion(targetId, dto.regionalOfficeId ?? null, id);
  }
}
