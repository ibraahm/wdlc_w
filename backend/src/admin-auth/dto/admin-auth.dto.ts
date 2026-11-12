import { IsEmail, IsString, MinLength, MaxLength, IsOptional, IsIn, IsBoolean, Matches } from 'class-validator';

import { IsAdminPassword } from '../../common/password.rules';
import { ADMIN_ROLES, AdminRole } from '../../auth/admin-roles';

export class MfaTicketDto {
  @IsString()
  @MaxLength(2048)
  ticket: string;
}

export class MfaTicketCodeDto extends MfaTicketDto {
  @IsString()
  @Matches(/^\d{6}$/, { message: 'Enter the 6-digit code from your authenticator app.' })
  code: string;
}

export class AdminInviteUserDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(2)
  name: string;

  @IsOptional()
  @IsIn(ADMIN_ROLES, { message: `role must be one of: ${ADMIN_ROLES.join(', ')}` })
  role?: AdminRole;

  @IsOptional()
  @IsString()
  regionalOfficeId?: string;

  // ISO date/time after which a time-bound role (e.g. AUDITOR) loses access.
  @IsOptional()
  @IsString()
  accessExpiresAt?: string;
}

export class AdminSetActiveDto {
  @IsBoolean()
  active: boolean;
}

export class AdminResetPasswordDto {
  @IsString()
  token: string;

  @IsAdminPassword()
  newPassword: string;
}

export class AdminChangePasswordDto {
  @IsString()
  currentPassword: string;

  @IsAdminPassword()
  newPassword: string;
}
