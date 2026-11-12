import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { PUBLISH_STATUSES } from '../../common/publish-status';

const NEWS_CATEGORIES = ['NEWS', 'PRESS'] as const;

export class CreateNewsPostDto {
  @IsString() @MaxLength(300) title: string;
  @IsString() @MaxLength(200) slug: string;
  @IsOptional() @IsEnum(NEWS_CATEGORIES) category?: string;
  @IsOptional() @IsString() @MaxLength(500) summary?: string;
  @IsOptional() @IsString() body?: string;
  @IsOptional() @IsString() @MaxLength(200) author?: string;
  @IsOptional() @IsString() @MaxLength(500) imageUrl?: string;
  @IsOptional() @IsEnum(PUBLISH_STATUSES) status?: string;
  @IsOptional() publishedAt?: string;
}

export class UpdateNewsPostDto {
  @IsOptional() @IsString() @MaxLength(300) title?: string;
  @IsOptional() @IsString() @MaxLength(200) slug?: string;
  @IsOptional() @IsEnum(NEWS_CATEGORIES) category?: string;
  @IsOptional() @IsString() @MaxLength(500) summary?: string;
  @IsOptional() @IsString() body?: string;
  @IsOptional() @IsString() @MaxLength(200) author?: string;
  @IsOptional() @IsString() @MaxLength(500) imageUrl?: string;
  @IsOptional() @IsEnum(PUBLISH_STATUSES) status?: string;
  @IsOptional() publishedAt?: string | null;
}
