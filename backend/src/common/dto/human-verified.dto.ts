import { IsOptional, IsString, MaxLength } from 'class-validator';

/** Base for any public request body that carries a human-verification answer. */
export class HumanVerifiedDto {
  @IsOptional() @IsString() @MaxLength(3000) humanVerificationToken?: string;
  @IsOptional() @IsString() @MaxLength(40) humanVerificationAnswer?: string;
}
