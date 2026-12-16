import type { CurrentUserDto, LoginResponseDto } from '@challengeu/contracts';
import { apiFetch } from '../api';

export const authKeys = {
  me: (token: string | null) => ['auth', 'me', token] as const,
};

export const fetchCurrentUser = () => apiFetch<CurrentUserDto>('/auth/me');

export const loginRequest = (email: string) =>
  apiFetch<LoginResponseDto>('/auth/login', { method: 'POST', body: { email } });
