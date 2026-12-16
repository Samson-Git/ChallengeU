import { createContext, useContext } from 'react';
import type { CurrentUserDto } from '@challengeu/contracts';

export interface AuthContextValue {
  user: CurrentUserDto | null;
  /** True while a saved session is being checked (GET /auth/me). */
  isLoading: boolean;
  login(email: string): Promise<CurrentUserDto>;
  logout(): void;
}

/** Provided by AuthProvider in the app, or injected directly in tests. */
export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside an AuthProvider');
  return value;
}
