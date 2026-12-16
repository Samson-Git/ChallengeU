import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import type { Role } from '@challengeu/contracts';
import type { AuthenticatedRequest, AuthUser } from './auth-user';

export const IS_PUBLIC_KEY = 'auth:isPublic';
export const ROLES_KEY = 'auth:roles';

/** Route reachable without a token. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/** Route restricted to the given roles (any authenticated user when absent). */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

/** The acting user, as verified by AuthGuard. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthUser | undefined =>
    context.switchToHttp().getRequest<AuthenticatedRequest>().user,
);
