import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PUBLISH_STATUSES } from '../../common/publish-status';
import { ASSIGN_REASONS, AUDIENCES, EXCEPTION_DECISIONS, EXCEPTION_TYPES } from '../training-rules';


export class SubmitQuizDto {
  @IsArray()
  @ArrayMaxSize(100)
  @IsInt({ each: true })
  answers: number[];
}

export class SetLanguageDto {
  @IsString() @MaxLength(8) language: string;
}

export class UpsertCourseDto {
  @IsOptional() @IsString() @MaxLength(120) title?: string;
  @IsOptional() @IsString() @MaxLength(80) slug?: string;
  @IsOptional() @IsString() @MaxLength(60) category?: string;
  @IsOptional() @IsString() @MaxLength(500) description?: string;
  @IsOptional() @IsString() @MaxLength(100_000) contentHtml?: string;
  @IsOptional() questions?: unknown;
  @IsOptional() @IsInt() @Min(1) @Max(100) passingScore?: number;
  @IsOptional() @IsIn(AUDIENCES) audience?: string;
  @IsOptional() @IsString() @MaxLength(400) targetStates?: string;
  @IsOptional() @IsString() @MaxLength(2000) targetBranches?: string;
  @IsOptional() @IsIn(PUBLISH_STATUSES) status?: string;
  @IsOptional() @IsInt() order?: number;
  @IsOptional() @IsString() @MaxLength(8) language?: string;
  @IsOptional() @IsString() @MaxLength(80) translationGroup?: string;
  @IsOptional() @IsString() @MaxLength(40) dueAt?: string;
  @IsOptional() @IsBoolean() requireLessons?: boolean;
  @IsOptional() @IsBoolean() requireAck?: boolean;
  @IsOptional() @IsString() @MaxLength(1000) policyStatement?: string;
}

export class CreateAssignmentDto {
  @IsString() courseId: string;
  @IsOptional() @IsString() agentId?: string;
  @IsOptional() @IsString() @MaxLength(40) branchCode?: string;
  @IsIn(ASSIGN_REASONS) reason: string;
  @IsOptional() @IsString() @MaxLength(500) note?: string;
  @IsOptional() @IsString() @MaxLength(40) dueAt?: string;
}

export class UpdateAssignmentDto {
  @IsOptional() @IsIn(ASSIGN_REASONS) reason?: string;
  @IsOptional() @IsString() @MaxLength(500) note?: string;
  @IsOptional() @IsString() @MaxLength(40) dueAt?: string;
  @IsOptional() @IsBoolean() active?: boolean;
}

export class CreateExceptionDto {
  @IsString() courseId: string;
  @IsOptional() @IsString() agentId?: string;
  @IsOptional() @IsString() @MaxLength(40) branchCode?: string;
  @IsIn(EXCEPTION_TYPES) type: string;
  @IsString() @MaxLength(500) reason: string;
  @IsOptional() @IsString() @MaxLength(500) note?: string;
  @IsOptional() @IsString() @MaxLength(40) expiresAt?: string;
}

export class DecideExceptionDto {
  @IsIn(EXCEPTION_DECISIONS) status: string;
  @IsOptional() @IsString() @MaxLength(500) note?: string;
}

export class UpsertSectionDto {
  @IsOptional() @IsString() @MaxLength(160) title?: string;
  @IsOptional() @IsInt() order?: number;
}

export class UpsertLessonDto {
  @IsOptional() @IsString() @MaxLength(200) title?: string;
  @IsOptional() @IsInt() order?: number;
  @IsOptional() @IsString() @MaxLength(100_000) contentHtml?: string;
  @IsOptional() @IsString() @MaxLength(1000) videoUrl?: string;
  @IsOptional() @IsInt() @Min(0) @Max(100000) durationMinutes?: number;
}

export class UpsertResourceDto {
  @IsOptional() @IsString() @MaxLength(160) title?: string;
  @IsOptional() @IsString() @MaxLength(60) category?: string;
  @IsOptional() @IsString() @MaxLength(500) description?: string;
  @IsOptional() @IsString() @MaxLength(1000) url?: string;
  @IsOptional() @IsBoolean() allowDownload?: boolean;
  @IsOptional() @IsIn(AUDIENCES) audience?: string;
  @IsOptional() @IsString() @MaxLength(400) targetStates?: string;
  @IsOptional() @IsString() @MaxLength(2000) targetBranches?: string;
  @IsOptional() @IsIn(PUBLISH_STATUSES) status?: string;
  @IsOptional() @IsInt() order?: number;
}
