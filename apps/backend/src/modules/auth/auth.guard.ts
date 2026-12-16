import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ROLES } from '@challengeu/contracts';
import type { AccessTokenPayload, AuthenticatedRequest } from './auth-user';
import { IS_PUBLIC_KEY } from './decorators';

function bearerToken(request: AuthenticatedRequest): string | undefined {
  const header = request.headers['authorization'];
  const [scheme, token] = (typeof header === 'string' ? header : '').split(' ');
  return scheme?.toLowerCase() === 'bearer' && token ? token : undefined;
}

/** Global guard: every route needs a valid Bearer JWT unless it is marked @Public(). */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = bearerToken(request);
    if (!token) throw new UnauthorizedException('Missing bearer token');

    let payload: AccessTokenPayload;
    try {
      payload = await this.jwt.verifyAsync<AccessTokenPayload>(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
    if (typeof payload.sub !== 'string' || !ROLES.includes(payload.role)) {
      throw new UnauthorizedException('Invalid token claims');
    }

    request.user = { id: payload.sub, role: payload.role };
    return true;
  }
}
