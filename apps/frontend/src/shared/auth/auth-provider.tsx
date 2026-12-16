import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { onUnauthorized } from '../api';
import { authKeys, fetchCurrentUser, loginRequest } from './auth-api';
import { AuthContext, type AuthContextValue } from './auth-context';
import { clearToken, getToken, setToken } from './token-storage';

/** Session state: the token lives in localStorage, the user comes from GET /auth/me. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setTokenState] = useState<string | null>(() => getToken());

  const me = useQuery({
    queryKey: authKeys.me(token),
    queryFn: fetchCurrentUser,
    enabled: token !== null,
    staleTime: Infinity,
  });

  const endSession = useCallback(() => {
    setTokenState(null);
    queryClient.clear();
  }, [queryClient]);

  // The http client already cleared the token; RequireAuth then redirects to /login.
  useEffect(() => onUnauthorized(endSession), [endSession]);

  const login = useCallback(
    async (email: string) => {
      const { accessToken, user } = await loginRequest(email);
      setToken(accessToken);
      queryClient.setQueryData(authKeys.me(accessToken), user);
      setTokenState(accessToken);
      return user;
    },
    [queryClient],
  );

  const logout = useCallback(() => {
    clearToken();
    endSession();
  }, [endSession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: token ? (me.data ?? null) : null,
      isLoading: token !== null && me.isPending,
      login,
      logout,
    }),
    [token, me.data, me.isPending, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
