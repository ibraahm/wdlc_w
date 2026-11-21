import { IsEmail, IsString, MinLength, MaxLength, IsOptional, IsIn, IsBoolean, Matches } from 'class-validator';

import { HumanVerifiedDto } from '../../common/dto/human-verified.dto';
import { IsAdminPassword } from '../../common/password.rules';
import { ADMIN_ROLES, AdminRole } from '../../auth/admin-roles';

export class LoginDto extends HumanVerifiedDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;
}

export class RefreshDto {
  @IsString()
  refreshToken: string;
}

export class ForgotPasswordDto extends HumanVerifiedDto {
  @IsEmail()
  email: string;
}

export class GoogleLoginDto {
  // The Google Identity Services ID token (a signed JWT). Verified server-side.
  @IsString()
  @MinLength(20)
  credential: string;
}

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

  // ISO date/time after which the account loses access; omit for no expiry.
  @IsOptional()
  @IsString()
  accessExpiresAt?: string;
}

export class AdminSetRoleDto {
  @IsIn(ADMIN_ROLES, { message: `role must be one of: ${ADMIN_ROLES.join(', ')}` })
  role: AdminRole;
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
