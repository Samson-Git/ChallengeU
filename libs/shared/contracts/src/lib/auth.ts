import { z } from 'zod';
import type { SupportedTimezone } from './common';
import type { Role } from './enums';

export const LoginRequestSchema = z.object({ email: z.email() });
export type LoginRequest = z.infer<typeof LoginRequestSchema>;

export interface CurrentUserDto {
  id: string;
  email: string;
  name: string;
  role: Role;
  timezone: SupportedTimezone;
}

export interface LoginResponseDto {
  accessToken: string;
  user: CurrentUserDto;
}

export interface DemoAccountDto {
  email: string;
  name: string;
  role: Role;
  timezone: SupportedTimezone;
}
