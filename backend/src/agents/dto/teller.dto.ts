import { IsBoolean, IsEmail, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { HumanVerifiedDto } from '../../common/dto/human-verified.dto';
import { IsBranchCode } from '../branch-code';
import { enumOf } from '../../common/enum-of';

export const TELLER_STATUSES = ['NEW', 'UNDER_REVIEW', 'APPROVED', 'REJECTED'] as const;
export type TellerStatus = (typeof TELLER_STATUSES)[number];
export const TELLER_STATUS = enumOf(TELLER_STATUSES);

export class SubmitTellerDto extends HumanVerifiedDto {
  @IsBranchCode('Branch code must be 6 lowercase letters/digits (ask your agent)')
  branchCode: string;
  @IsString() @MaxLength(80) firstName: string;
  @IsString() @MaxLength(80) lastName: string;
  @IsEmail() email: string;
  @IsString() @MaxLength(30) phone: string;
  @IsOptional() @IsString() @MaxLength(200) addressLine?: string;
  @IsOptional() @IsString() @MaxLength(80) city?: string;
  @IsOptional() @IsString() @MaxLength(40) state?: string;
  @IsOptional() @IsString() @MaxLength(15) zip?: string;
  @IsOptional() @IsString() @MaxLength(160) signatureName?: string;
  @IsBoolean() signatureConsent: boolean;
}

export class UpdateTellerDto {
  @IsOptional() @IsBranchCode('Branch code must be 6 lowercase letters/digits')
  branchCode?: string;
  @IsOptional() @IsIn(TELLER_STATUSES)
  status?: TellerStatus;
}
