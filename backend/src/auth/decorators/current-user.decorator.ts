import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AdminRole } from '../admin-roles';

/** What the admin JWT strategy puts on the request. */
export interface AdminAuthUser {
  id: string;
  email: string;
  role: AdminRole;
  name: string;
  portal: 'admin';
}

/** What the agent-portal JWT strategy puts on the request. */
export interface AgentAuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  status: string;
  portal: 'agent';
}

export const CurrentUser = createParamDecorator(
  (data: keyof AdminAuthUser | keyof AgentAuthUser | undefined, ctx: ExecutionContext) => {
    const req = ctx.switchToHttp().getRequest();
    return data ? req.user?.[data] : req.user;
  },
);
