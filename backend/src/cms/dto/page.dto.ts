import { IsArray, IsBoolean, IsISO8601, IsOptional, IsString, Matches, MaxLength, MinLength, ValidateIf } from 'class-validator';

// MUST MATCH packages/shared/src/pages/paths.ts (PAGE_PATH_PATTERN) and api.ts
// (the *_MAX lengths). The backend is a separate package and cannot import
// them; apps/admin/src/features/pages/contract.test.ts fails when they differ.
export const PAGE_PATH_PATTERN = /^\/(us|company)(?:\/[a-z0-9]+(?:-[a-z0-9]+)*){0,3}$/;
export const PAGE_TITLE_MAX = 120;
export const SEO_TITLE_MAX = 70;
export const SEO_DESCRIPTION_MAX = 200;

const PATH_MESSAGE = 'path must be /us/… or /company/…, in lowercase letters, numbers and hyphens';

export class CreatePageDto {
  @IsString() @MinLength(1) @MaxLength(PAGE_TITLE_MAX) title: string;
  @IsString() @MaxLength(200) @Matches(PAGE_PATH_PATTERN, { message: PATH_MESSAGE }) path: string;
  /** Blocks to start from: a template, or the page being duplicated. */
  @IsOptional() @IsArray() blocks?: unknown[];
  @IsOptional() @IsString() @MaxLength(SEO_TITLE_MAX) seoTitle?: string;
  @IsOptional() @IsString() @MaxLength(SEO_DESCRIPTION_MAX) seoDescription?: string;
}

/** Names a page built into the website's code, for its first change in the console. */
export class BuiltInPageDto {
  @IsString() @Matches(/^[a-zA-Z]{2,40}$/) key: string;
  @IsString() @MaxLength(200) @Matches(PAGE_PATH_PATTERN, { message: PATH_MESSAGE }) path: string;
  @IsString() @MinLength(1) @MaxLength(PAGE_TITLE_MAX) title: string;
}

export class UpdatePageDto {
  @IsOptional() @IsString() @MinLength(1) @MaxLength(PAGE_TITLE_MAX) title?: string;
  @IsOptional() @IsString() @MaxLength(200) @Matches(PAGE_PATH_PATTERN, { message: PATH_MESSAGE }) path?: string;
  /** '' clears the override, so the page goes back to its own title. */
  @IsOptional() @IsString() @MaxLength(SEO_TITLE_MAX) seoTitle?: string;
  @IsOptional() @IsString() @MaxLength(SEO_DESCRIPTION_MAX) seoDescription?: string;
  @IsOptional() @IsBoolean() noindex?: boolean;
  /** The working copy. Saved as a draft; visitors see it once the page is published. */
  @IsOptional() @IsArray() blocks?: unknown[];
}

export class PublishPageDto {
  /** Blocks to publish, when the editor publishes without saving a draft first. */
  @IsOptional() @IsArray() blocks?: unknown[];
  /** Go live at this time instead of now. null clears a schedule. */
  @IsOptional() @ValidateIf((_o, v) => v !== null) @IsISO8601() publishAt?: string | null;
}
