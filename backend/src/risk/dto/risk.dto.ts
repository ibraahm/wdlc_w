import { IsArray, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateRiskDto {
  @IsArray() factors: { key: string; label?: string; rating: number }[];
  @IsOptional() @IsString() @MaxLength(4000) notes?: string;
}
