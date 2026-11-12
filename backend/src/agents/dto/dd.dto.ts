import { IsBoolean, IsIn, IsISO8601, IsOptional, IsString, MaxLength } from 'class-validator';
import { DD_STAGES, DDStage, RISK_RATINGS } from '../dd-catalog';
import { IsBranchCode } from '../branch-code';
import { ENTITY_TYPES } from '../applicant.util';
import { enumOf } from '../../common/enum-of';

export class CreateDDFileDto {
  @IsString()
  @MaxLength(200)
  agentName: string;

  @IsOptional()
  @IsIn(ENTITY_TYPES)
  entityType?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  states?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  regionalOffice?: string;

  // Optionally seed the file from an existing public application.
  @IsOptional()
  @IsString()
  applicationId?: string;
}

export class UpdateDocumentDto {
  @IsOptional()
  @IsBoolean()
  present?: boolean;

  @IsOptional()
  @IsISO8601()
  expiry?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  // Validated as a real http(s) URL in the service; null/empty clears the link.
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  dropboxUrl?: string | null;
}

export class SetStageDto {
  @IsIn(DD_STAGES)
  stage: DDStage;
}

export class SetRiskDto {
  @IsIn(RISK_RATINGS)
  riskRating: string;
}

export class RecordReviewDto {
  // Reviewer is the signed-in admin; this is only a fallback label when that
  // admin row has neither a name nor an email.
  @IsOptional()
  @IsString()
  @MaxLength(200)
  reviewedBy?: string;

  @IsOptional()
  @IsISO8601()
  nextReviewDueAt?: string;
}

export class SetBranchCodeDto {
  @IsBranchCode('Branch code must be exactly 6 lowercase letters/digits (e.g. uswdlc)')
  branchCode: string;
}

export const SIGNATURE_DOC_STATUSES = ['PENDING', 'SENT', 'SIGNED', 'DECLINED'] as const;
export const SIGNATURE_DOC_STATUS = enumOf(SIGNATURE_DOC_STATUSES);

export class AddSignatureDocDto {
  @IsString() @MaxLength(200) label: string;
  @IsOptional() @IsString() @MaxLength(60) method?: string;
}

export class UpdateSignatureDocDto {
  @IsOptional() @IsString() @MaxLength(200) label?: string;
  @IsOptional() @IsIn(SIGNATURE_DOC_STATUSES) status?: string;
  @IsOptional() @IsString() @MaxLength(60) method?: string | null;
  @IsOptional() @IsISO8601() sentAt?: string | null;
  @IsOptional() @IsISO8601() signedAt?: string | null;
  @IsOptional() @IsString() @MaxLength(500) notes?: string | null;
}
