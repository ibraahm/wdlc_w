import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateNewsPostDto {
  @IsString() @MaxLength(300) title: string;
  @IsString() @MaxLength(200) slug: string;
  @IsOptional() @IsEnum(['NEWS', 'PRESS']) category?: string;
  @IsOptional() @IsString() @MaxLength(500) summary?: string;
  @IsOptional() @IsString() body?: string;
  @IsOptional() @IsString() @MaxLength(200) author?: string;
  @IsOptional() @IsString() @MaxLength(500) imageUrl?: string;
  @IsOptional() @IsEnum(['DRAFT', 'PUBLISHED']) status?: string;
  @IsOptional() publishedAt?: string;
}

export class UpdateNewsPostDto {
  @IsOptional() @IsString() @MaxLength(300) title?: string;
  @IsOptional() @IsString() @MaxLength(200) slug?: string;
  @IsOptional() @IsEnum(['NEWS', 'PRESS']) category?: string;
  @IsOptional() @IsString() @MaxLength(500) summary?: string;
  @IsOptional() @IsString() body?: string;
  @IsOptional() @IsString() @MaxLength(200) author?: string;
  @IsOptional() @IsString() @MaxLength(500) imageUrl?: string;
  @IsOptional() @IsEnum(['DRAFT', 'PUBLISHED']) status?: string;
  @IsOptional() publishedAt?: string | null;
}
