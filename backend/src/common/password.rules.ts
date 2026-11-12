import { applyDecorators } from '@nestjs/common';
import { IsString, MinLength } from 'class-validator';

/** A password an admin chooses for themselves. */
export const IsAdminPassword = () => applyDecorators(IsString(), MinLength(12));

/** The hand-over credential an admin can set for a branch user. */
export const branchHandoverPassword = (branchCode: string) => `${branchCode.toUpperCase()}@2026WDLC`;
