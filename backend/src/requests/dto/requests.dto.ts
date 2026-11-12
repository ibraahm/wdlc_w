import { IsArray, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { enumOf } from '../../common/enum-of';

export const REQUEST_TYPES = ['RISK_ASSESSMENT', 'LOCATION_DD', 'CHECKLIST', 'PHOTOS', 'OTHER'] as const;
export const REQUEST_TYPE = enumOf(REQUEST_TYPES);
export const REQUEST_STATUSES = ['OPEN', 'IN_REVIEW', 'NEEDS_INFO', 'APPROVED', 'REJECTED', 'CLOSED'] as const;
export const REQUEST_STATUS = enumOf(REQUEST_STATUSES);

export class CreateRequestDto {
  @IsOptional() @IsIn(REQUEST_TYPES) type?: string;
  @IsString() @MaxLength(200) subject: string;
  @IsOptional() @IsString() @MaxLength(5000) details?: string;
  @IsOptional() @IsArray() attachments?: unknown[];
}

export class UpdateRequestDto {
  @IsOptional() @IsIn(REQUEST_STATUSES) status?: string;
  @IsOptional() @IsString() @MaxLength(120) assignee?: string;
}

export class MessageDto {
  @IsString() @MaxLength(5000) body: string;
}
