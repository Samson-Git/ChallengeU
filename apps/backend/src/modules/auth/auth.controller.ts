import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  LoginRequestSchema,
  type CurrentUserDto,
  type DemoAccountDto,
  type LoginRequest,
  type LoginResponseDto,
} from '@challengeu/contracts';
import { ZodValidationPipe } from '../../common/http/zod-validation.pipe';
import type { AuthUser } from './auth-user';
import { AuthService } from './auth.service';
import { CurrentUser, Public } from './decorators';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body(new ZodValidationPipe(LoginRequestSchema)) body: LoginRequest): Promise<LoginResponseDto> {
    return this.auth.login(body.email);
  }

  @Get('me')
  me(@CurrentUser() user: AuthUser): Promise<CurrentUserDto> {
    return this.auth.me(user.id);
  }

  @Public()
  @Get('demo-accounts')
  demoAccounts(): Promise<DemoAccountDto[]> {
    return this.auth.demoAccounts();
  }
}
