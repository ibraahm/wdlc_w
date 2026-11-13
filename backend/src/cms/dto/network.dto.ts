import { IsArray, IsBoolean, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class PayoutDetailsDto {
  @IsOptional() @IsArray() mobileMoney?: string[];
  @IsOptional() @IsString() @MaxLength(200) cashPartner?: string;
  @IsOptional() @IsString() @MaxLength(200) bankName?: string;
  // Plain text shown on the public corridor page (rendered escaped, not as HTML).
  @IsOptional() @IsString() @MaxLength(3000) overview?: string;
}

export class CreateNetworkCountryDto {
  @IsString() @MaxLength(200) name: string;
  @IsOptional() @IsArray() payoutTypes?: string[];
  @IsOptional() @ValidateNested() @Type(() => PayoutDetailsDto) payoutDetails?: PayoutDetailsDto;
  @IsOptional() @IsString() @MaxLength(500) flagUrl?: string;
  @IsOptional() @IsBoolean() active?: boolean;
}

export class UpdateNetworkCountryDto {
  @IsOptional() @IsString() @MaxLength(200) name?: string;
  @IsOptional() @IsArray() payoutTypes?: string[];
  @IsOptional() @ValidateNested() @Type(() => PayoutDetailsDto) payoutDetails?: PayoutDetailsDto;
  @IsOptional() @IsString() @MaxLength(500) flagUrl?: string;
  @IsOptional() @IsBoolean() active?: boolean;
}
