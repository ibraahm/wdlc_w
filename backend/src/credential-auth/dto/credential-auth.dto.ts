import { IsEmail, IsString, MinLength } from 'class-validator';
import { HumanVerifiedDto } from '../../common/dto/human-verified.dto';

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
