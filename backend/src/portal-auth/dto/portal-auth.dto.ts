import { IsString } from 'class-validator';
import { IsAgentPassword } from '../../common/password.rules';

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
