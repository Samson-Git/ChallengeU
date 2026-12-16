import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  ROLES,
  type CurrentUserDto,
  type DemoAccountDto,
  type LoginResponseDto,
} from '@challengeu/contracts';
import { UsersService } from '../users';
import type { AccessTokenPayload } from './auth-user';
import { toCurrentUserDto, toDemoAccountDto } from './auth.mapper';
import { InvalidCredentialsError, UnauthenticatedError } from './domain/auth.errors';

/**
 * Passwordless login (documented demo trade-off): knowing a registered email is enough.
 * Suspended students can log in. After login, identity only ever comes from the signed JWT.
 */
@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
  ) {}

  async login(email: string): Promise<LoginResponseDto> {
    const user = await this.users.findByEmail(email);
    if (!user) throw new InvalidCredentialsError();

    const payload: AccessTokenPayload = { sub: user.id, role: user.role };
    return { accessToken: await this.jwt.signAsync(payload), user: toCurrentUserDto(user) };
  }

  async me(userId: string): Promise<CurrentUserDto> {
    const user = await this.users.findById(userId);
    if (!user) throw new UnauthenticatedError();
    return toCurrentUserDto(user);
  }

  async demoAccounts(): Promise<DemoAccountDto[]> {
    const users = await this.users.listAll();
    return users
      .sort((a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role) || a.name.localeCompare(b.name))
      .map(toDemoAccountDto);
  }
}
