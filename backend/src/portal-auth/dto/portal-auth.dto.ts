import { IsEmail, IsString, MinLength } from 'class-validator';
import { IsAgentPassword } from '../../common/password.rules';
import { HumanVerifiedDto } from '../../common/dto/human-verified.dto';

export class AgentLoginDto extends HumanVerifiedDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;
}

export class AgentRefreshDto {
  @IsString()
  refreshToken: string;
}

export class AgentForgotPasswordDto extends HumanVerifiedDto {
  @IsEmail()
  email: string;
}

export class AgentResetPasswordDto {
  @IsString()
  token: string;

  @IsAgentPassword()
  newPassword: string;
}

export class AgentChangePasswordDto {
  @IsString()
  currentPassword: string;

  @IsAgentPassword()
  newPassword: string;
}

export class VerifyEmailDto {
  @IsString()
  token: string;
}

export class GoogleLoginDto {
  // The Google Identity Services ID token (a signed JWT). Verified server-side.
  @IsString()
  @MinLength(20)
  credential: string;
}
