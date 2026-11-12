import {
  IsIn,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { HumanVerifiedDto } from '../../common/dto/human-verified.dto';

export class SubmitFormDto extends HumanVerifiedDto {
  @IsObject() data: Record<string, unknown>;
  @IsOptional() @IsString() @MaxLength(120) verificationAction?: string;
}

export class SetSubmissionStatusDto {
  @IsString() @IsIn(['NEW', 'IN_PROGRESS', 'RESPONDED', 'CLOSED']) status: string;
  @IsOptional() @IsString() @MaxLength(120) assignee?: string;
}

export class SubmissionNoteDto {
  @IsString() @MaxLength(5000) body: string;
}

export class SubmissionReplyDto {
  @IsString() @MaxLength(200) subject: string;
  @IsString() @MaxLength(8000) body: string;
}
