import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, type RenderOptions } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import type { CurrentUserDto } from '@challengeu/contracts';
import { AuthContext, type AuthContextValue } from '../shared/auth';

interface RenderWithProvidersOptions extends Omit<RenderOptions, 'wrapper'> {
  /** The logged-in user (null = logged out). */
  user?: CurrentUserDto | null;
  /** Initial URL of the MemoryRouter. */
  route?: string;
  /** Overrides of the injected AuthContext (e.g. a login mock). */
  auth?: Partial<AuthContextValue>;
}

/** Renders with a fresh QueryClient (no retries), a MemoryRouter and an injected AuthContext. */
export function renderWithProviders(ui: ReactElement, options: RenderWithProvidersOptions = {}) {
  const { user = null, route = '/', auth: authOverrides, ...renderOptions } = options;
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const auth: AuthContextValue = {
    user,
    isLoading: false,
    login: vi.fn(async () => {
      throw new Error('login not mocked in this test');
    }),
    logout: vi.fn(),
    ...authOverrides,
  };

  const result = render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={auth}>
        <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
    renderOptions,
  );
  return { ...result, auth, queryClient };
}

export const testUsers = {
  student: { id: 'u-student', email: 'alice.student@challengeu.test', name: 'Alice Martin', role: 'STUDENT', timezone: 'America/Toronto' },
  coach: { id: 'u-coach', email: 'sophie.coach@challengeu.test', name: 'Sophie Tremblay', role: 'COACH', timezone: 'America/Toronto' },
  staff: { id: 'u-staff', email: 'emma.enrollment@challengeu.test', name: 'Emma Gagnon', role: 'ENROLLMENT_STAFF', timezone: 'America/Toronto' },
} satisfies Record<string, CurrentUserDto>;
