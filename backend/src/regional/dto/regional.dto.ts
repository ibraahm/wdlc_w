import { IsBoolean, IsEmail, IsOptional, IsString, MaxLength } from 'class-validator';

/** Used for both create and update; the service requires `code` and `name` on create. */
export class UpsertOfficeDto {
  @IsOptional() @IsString() @MaxLength(20) code?: string;
  @IsOptional() @IsString() @MaxLength(120) name?: string;
  @IsOptional() @IsString() @MaxLength(400) states?: string;
  @IsOptional() @IsEmail() contactEmail?: string;
  @IsOptional() @IsString() @MaxLength(40) contactPhone?: string;
  @IsOptional() @IsBoolean() active?: boolean;
}
