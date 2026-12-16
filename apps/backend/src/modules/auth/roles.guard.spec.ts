import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Role } from '@challengeu/contracts';
import { Roles } from './decorators';
import { RolesGuard } from './roles.guard';

class TestController {
  @Roles('COACH')
  coachOnly(): void {
    return undefined;
  }

  anyone(): void {
    return undefined;
  }
}

function contextFor(handler: keyof TestController, role?: Role): ExecutionContext {
  const request = { headers: {}, user: role ? { id: 'user-1', role } : undefined };
  return {
    getHandler: () => TestController.prototype[handler],
    getClass: () => TestController,
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  const guard = new RolesGuard(new Reflector());

  it('allows a user whose role is listed', () => {
    expect(guard.canActivate(contextFor('coachOnly', 'COACH'))).toBe(true);
  });

  it('forbids a user whose role is not listed', () => {
    expect(() => guard.canActivate(contextFor('coachOnly', 'STUDENT'))).toThrow(ForbiddenException);
  });

  it('allows any authenticated user when no role is required', () => {
    expect(guard.canActivate(contextFor('anyone', 'STUDENT'))).toBe(true);
  });
});
