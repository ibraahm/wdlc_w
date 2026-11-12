import { applyDecorators } from '@nestjs/common';
import { IsString, Matches, MinLength } from 'class-validator';

/** A password an admin chooses for themselves. */
export const IsAdminPassword = () => applyDecorators(IsString(), MinLength(12));

const AGENT_PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&^#\-_])[A-Za-z\d@$!%*?&^#\-_]{10,}$/;

/** A password an agent-portal user chooses for themselves. */
export const IsAgentPassword = () =>
  applyDecorators(
    IsString(),
    MinLength(10),
    Matches(AGENT_PASSWORD, { message: 'Password must contain uppercase, lowercase, number, and special character' }),
  );

/**
 * The hand-over credential an admin can set for a branch user. It satisfies
 * the agent password rule, and the user must change it at first sign-in.
 */
export const branchHandoverPassword = (branchCode: string) => `${branchCode.toUpperCase()}@2026WDLC`;
