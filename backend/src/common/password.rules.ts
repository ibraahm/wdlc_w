import { applyDecorators } from '@nestjs/common';
import { IsString, MinLength } from 'class-validator';

/** A password an admin chooses for themselves. */
export const IsAdminPassword = () => applyDecorators(IsString(), MinLength(12));
